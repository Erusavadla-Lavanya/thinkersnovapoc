import { BadRequestException, Injectable, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  AdminUpdateUserAttributesCommand,
  AuthFlowType,
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
  ForgotPasswordCommand,
  InitiateAuthCommand,
  RevokeTokenCommand,
} from '@aws-sdk/client-cognito-identity-provider';

export interface CognitoTokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  expiresIn: number; // seconds
}
import { createRemoteJWKSet, jwtVerify } from 'jose';

@Injectable()
export class CognitoService {
  private cognitoClient?: CognitoIdentityProviderClient;
  private jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

  constructor() {
    const poolId = process.env.COGNITO_USER_POOL_ID;
    const region = process.env.COGNITO_REGION || 'us-east-1';
    if (poolId) {
      this.cognitoClient = new CognitoIdentityProviderClient({ region });
    }
  }

  cognitoConfig() {
    return {
      poolId: process.env.COGNITO_USER_POOL_ID,
      clientId: process.env.COGNITO_CLIENT_ID,
      region: process.env.COGNITO_REGION || 'us-east-1',
    };
  }

  requireCognitoClient(): CognitoIdentityProviderClient {
    const { poolId, clientId } = this.cognitoConfig();
    if (!this.cognitoClient || !poolId || !clientId) {
      throw new InternalServerErrorException(
        'AWS Cognito is not configured. Set COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, COGNITO_REGION and AWS credentials (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY) in .env.',
      );
    }
    return this.cognitoClient;
  }

  async verifyCognitoToken(token: string): Promise<any> {
    const { poolId, clientId, region } = this.cognitoConfig();
    if (!poolId || !clientId) {
      throw new UnauthorizedException('Cognito is not configured');
    }

    const issuer = `https://cognito-idp.${region}.amazonaws.com/${poolId}`;
    let jwks = this.jwksCache.get(issuer);
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
      this.jwksCache.set(issuer, jwks);
    }

    try {
      const { payload } = await jwtVerify(token, jwks, { issuer });

      const tokenUse = (payload as any).token_use;
      const aud = (payload as any).aud;
      const audMatches =
        (payload as any).client_id === clientId ||
        aud === clientId ||
        (Array.isArray(aud) && aud.includes(clientId));

      if (!['access', 'id'].includes(tokenUse) || !audMatches) {
        throw new UnauthorizedException('Invalid token');
      }

      return payload;
    } catch (err: any) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Invalid token');
    }
  }

  async signInWithPassword(email: string, password: string): Promise<CognitoTokens> {
    const client = this.requireCognitoClient();
    const { clientId } = this.cognitoConfig();
    const cleanEmail = email.toLowerCase().trim();

    try {
      const response = await client.send(
        new InitiateAuthCommand({
          AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
          ClientId: clientId,
          AuthParameters: {
            USERNAME: cleanEmail,
            PASSWORD: password,
          },
        }),
      );

      if (!response.AuthenticationResult?.AccessToken || !response.AuthenticationResult?.IdToken) {
        const challenge = response.ChallengeName;
        if (challenge) {
          throw new UnauthorizedException(`Login challenge '${challenge}' is not supported via this endpoint`);
        }
        throw new UnauthorizedException('Invalid credentials');
      }

      return {
        accessToken: response.AuthenticationResult.AccessToken,
        idToken: response.AuthenticationResult.IdToken,
        refreshToken: response.AuthenticationResult.RefreshToken,
        expiresIn: response.AuthenticationResult.ExpiresIn ?? 3600,
      };
    } catch (err: any) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      console.warn('Cognito login failed:', err.message || err);
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  async provisionCognitoUser(
    email: string,
    password: string,
    role: string,
    tenantId: string | null,
  ): Promise<string | null> {
    const cleanEmail = email.toLowerCase().trim();
    const { poolId } = this.cognitoConfig();
    if (!this.cognitoClient || !poolId) {
      console.warn(`Cognito not configured — user ${cleanEmail} was NOT provisioned in Cognito and cannot sign in until provisioned.`);
      return null;
    }

    const attributes: { Name: string; Value: string }[] = [
      { Name: 'email', Value: cleanEmail },
      { Name: 'email_verified', Value: 'true' },
      { Name: 'custom:role', Value: role },
    ];
    if (tenantId) {
      attributes.push({ Name: 'custom:tenantId', Value: tenantId });
    }

    let username: string | null = null;
    const createUser = (attrs: { Name: string; Value: string }[]) =>
      this.cognitoClient!.send(
        new AdminCreateUserCommand({
          UserPoolId: poolId,
          Username: cleanEmail,
          UserAttributes: attrs,
          // No Cognito invitation email: its temporary password would be replaced by the
          // permanent password set below, so the emailed one would never work.
          MessageAction: 'SUPPRESS',
        }),
      );

    try {
      const created = await createUser(attributes);
      username = created.User?.Username || null;
    } catch (err: any) {
      if (err?.name === 'InvalidParameterException' && /attribute/i.test(err.message || '')) {
        console.warn(
          'Cognito pool does not define custom:role/custom:tenantId attributes — retrying without them (role/tenant are resolved from PostgreSQL).',
        );
        try {
          const created = await createUser(attributes.filter((a) => !a.Name.startsWith('custom:')));
          username = created.User?.Username || null;
        } catch (retryErr: any) {
          if (retryErr?.name === 'UsernameExistsException') {
            console.warn(`Cognito: user ${cleanEmail} already exists, syncing password.`);
          } else {
            console.error('Failed to provision user in Cognito pool:', retryErr.message || retryErr);
            return null;
          }
        }
      } else if (err?.name === 'UsernameExistsException') {
        console.warn(`Cognito: user ${cleanEmail} already exists, syncing password.`);
      } else {
        console.error('Failed to provision user in Cognito pool:', err.message || err);
        return null;
      }
    }

    try {
      await this.cognitoClient.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: poolId,
          Username: cleanEmail,
          Password: password,
          Permanent: true,
        }),
      );
      console.log(`Cognito: Successfully provisioned user ${cleanEmail} (${role})`);
    } catch (err: any) {
      console.error('Failed to set Cognito password:', err.message || err);
    }

    return username;
  }

  async setCognitoPassword(email: string, password: string): Promise<void> {
    const cleanEmail = email.toLowerCase().trim();
    const { poolId } = this.cognitoConfig();
    if (!this.cognitoClient || !poolId) {
      console.warn(`Cognito not configured — password for ${cleanEmail} was NOT updated in Cognito.`);
      return;
    }
    try {
      await this.cognitoClient.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: poolId,
          Username: cleanEmail,
          Password: password,
          Permanent: true,
        }),
      );
    } catch (err: any) {
      console.error('Failed to set Cognito password:', err.message || err);
    }
  }

  async deleteCognitoUser(email: string): Promise<void> {
    const cleanEmail = email.toLowerCase().trim();
    const { poolId } = this.cognitoConfig();
    if (!this.cognitoClient || !poolId) {
      return;
    }
    try {
      await this.cognitoClient.send(
        new AdminDeleteUserCommand({
          UserPoolId: poolId,
          Username: cleanEmail,
        }),
      );
    } catch (err: any) {
      console.warn('Could not delete Cognito user:', err.message || err);
    }
  }

  /** Exchanges a refresh token for new access/ID tokens (REFRESH_TOKEN_AUTH). */
  async refreshTokens(refreshToken: string): Promise<CognitoTokens> {
    const client = this.requireCognitoClient();
    const { clientId } = this.cognitoConfig();
    try {
      const response = await client.send(
        new InitiateAuthCommand({
          AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
          ClientId: clientId,
          AuthParameters: { REFRESH_TOKEN: refreshToken },
        }),
      );
      const result = response.AuthenticationResult;
      if (!result?.AccessToken || !result?.IdToken) {
        throw new UnauthorizedException('Session expired, please sign in again');
      }
      return {
        accessToken: result.AccessToken,
        idToken: result.IdToken,
        refreshToken, // Cognito does not rotate refresh tokens by default
        expiresIn: result.ExpiresIn ?? 3600,
      };
    } catch (err: any) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Session expired, please sign in again');
    }
  }

  /** Revokes a refresh token (and the tokens issued from it). Best effort. */
  async revokeRefreshToken(refreshToken: string): Promise<void> {
    const { clientId } = this.cognitoConfig();
    if (!this.cognitoClient || !clientId) return;
    try {
      await this.cognitoClient.send(new RevokeTokenCommand({ ClientId: clientId, Token: refreshToken }));
    } catch (err: any) {
      console.warn('Could not revoke Cognito refresh token:', err.message || err);
    }
  }

  /**
   * Starts Cognito's forgot-password flow (sends a code by email).
   * Unknown users are not reported, so the endpoint cannot be used to discover accounts.
   */
  async forgotPassword(email: string): Promise<void> {
    const client = this.requireCognitoClient();
    const { clientId } = this.cognitoConfig();
    try {
      await client.send(new ForgotPasswordCommand({ ClientId: clientId, Username: email.toLowerCase().trim() }));
    } catch (err: any) {
      if (err?.name === 'UserNotFoundException') return;
      if (err?.name === 'LimitExceededException' || err?.name === 'TooManyRequestsException') {
        throw new BadRequestException('Too many attempts, please try again later');
      }
      console.error('Cognito forgotPassword failed:', err.message || err);
      throw new InternalServerErrorException('Could not start password reset');
    }
  }

  /** Completes the forgot-password flow with the emailed code. */
  async confirmForgotPassword(email: string, code: string, newPassword: string): Promise<void> {
    const client = this.requireCognitoClient();
    const { clientId } = this.cognitoConfig();
    try {
      await client.send(
        new ConfirmForgotPasswordCommand({
          ClientId: clientId,
          Username: email.toLowerCase().trim(),
          ConfirmationCode: code.trim(),
          Password: newPassword,
        }),
      );
    } catch (err: any) {
      const known: Record<string, string> = {
        CodeMismatchException: 'Invalid verification code',
        ExpiredCodeException: 'Verification code has expired, request a new one',
        InvalidPasswordException: 'Password does not meet the password policy',
        UserNotFoundException: 'Invalid verification code',
        LimitExceededException: 'Too many attempts, please try again later',
      };
      if (known[err?.name]) throw new BadRequestException(known[err.name]);
      console.error('Cognito confirmForgotPassword failed:', err.message || err);
      throw new InternalServerErrorException('Could not reset password');
    }
  }

  /**
   * Changes a user's email in Cognito. Requires the user pool to sign in by
   * email attribute (UsernameAttributes = email); a pool whose username *is*
   * the email cannot rename users, and this throws so the DB is not changed.
   */
  async updateCognitoEmail(oldEmail: string, newEmail: string): Promise<void> {
    const { poolId } = this.cognitoConfig();
    if (!this.cognitoClient || !poolId) {
      console.warn(`Cognito not configured — email for ${oldEmail} was NOT updated in Cognito.`);
      return;
    }
    try {
      await this.cognitoClient.send(
        new AdminUpdateUserAttributesCommand({
          UserPoolId: poolId,
          Username: oldEmail.toLowerCase().trim(),
          UserAttributes: [
            { Name: 'email', Value: newEmail.toLowerCase().trim() },
            { Name: 'email_verified', Value: 'true' },
          ],
        }),
      );
    } catch (err: any) {
      console.error('Failed to update Cognito email:', err.message || err);
      if (err?.name === 'AliasExistsException') {
        throw new BadRequestException('Another account already uses that email');
      }
      throw new BadRequestException(
        'Email could not be changed in AWS Cognito. The user pool must use email as a sign-in attribute to allow email changes.',
      );
    }
  }
}
