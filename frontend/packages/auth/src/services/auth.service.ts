import { signInWithRedirect } from 'aws-amplify/auth';

const redirectStandaloneAuthToHost = () => {
  const configuredHostUrl = process.env.HOST_URL?.trim().replace(/\/$/, '');

  if (configuredHostUrl) {
    if (window.location.origin !== configuredHostUrl) {
      window.location.href = configuredHostUrl;
    }
    return true;
  }

  // In local development the standalone Auth app runs on port 3001, while
  // the Host shell (which owns routing) runs on port 3000. The Auth app's
  // custom event has no Host listener on the standalone origin, so send the
  // browser to the Host; it restores the session from the API cookie.
  if (window.location.port === '3001') {
    const hostUrl = new URL(window.location.href);
    hostUrl.port = '3000';
    hostUrl.pathname = '/';
    hostUrl.search = '';
    hostUrl.hash = '';
    window.location.href = hostUrl.toString();
    return true;
  }

  return false;
};

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  companyName: string;
  domain: string;
  adminEmail: string;
  password?: string;
  subscriptionPlan?: string;
}

class AuthService {
  private baseUrl = process.env.API_URL || 'http://localhost:4000/api';

  async login(data: LoginRequest) {
    const res = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Login failed');
    }

    const payload = await res.json();

    if (payload.tokens?.accessToken) {
      sessionStorage.setItem('hrms.accessToken', payload.tokens.accessToken);
    }
    if (payload.tokens?.idToken) {
      sessionStorage.setItem('hrms.idToken', payload.tokens.idToken);
    }
    
    // Store user data in sessionStorage for host access
    sessionStorage.setItem('hrms.user', JSON.stringify(payload.user));
    
    window.dispatchEvent(new CustomEvent('hrms:auth-session', { detail: payload.user }));
    redirectStandaloneAuthToHost();
    return payload.user;
  }

  async register(data: RegisterRequest) {
    const res = await fetch(`${this.baseUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Registration failed');
    }

    return res.json();
  }

  async logout() {
    try {
      await fetch(`${this.baseUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (e) {
      console.error('Logout error', e);
    }
    sessionStorage.removeItem('hrms.user');
    sessionStorage.removeItem('hrms.accessToken');
    sessionStorage.removeItem('hrms.idToken');
    window.dispatchEvent(new CustomEvent('hrms:auth-logout'));
  }

  async getSession() {
    try {
      const me = () => fetch(`${this.baseUrl}/auth/me`, {
        credentials: 'include',
        headers: sessionStorage.getItem('hrms.accessToken') ? { Authorization: `Bearer ${sessionStorage.getItem('hrms.accessToken')}` } : {},
      });
      let res = await me();
      // The access cookie lasts about an hour; the refresh cookie keeps the person signed in until they sign out.
      if (res.status === 401) {
        const refreshed = await fetch(`${this.baseUrl}/auth/refresh`, { method: 'POST', credentials: 'include' });
        if (refreshed.ok) {
          const payload = await refreshed.json().catch(() => ({}));
          if (payload.tokens?.accessToken) sessionStorage.setItem('hrms.accessToken', payload.tokens.accessToken);
          if (payload.tokens?.idToken) sessionStorage.setItem('hrms.idToken', payload.tokens.idToken);
          res = await me();
        }
      }
      if (!res.ok) {
        sessionStorage.removeItem('hrms.user');
        return null;
      }
      const payload = await res.json();
      sessionStorage.setItem('hrms.user', JSON.stringify(payload.user));
      return payload.user;
    } catch (err) {
      sessionStorage.removeItem('hrms.user');
      return null;
    }
  }

  private async postJson(path: string, body: unknown, fallbackError: string) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = Array.isArray(payload.message) ? payload.message.join('; ') : payload.message;
      throw new Error(message || fallbackError);
    }
    return payload;
  }

  async forgotPassword(email: string) {
    await this.postJson('/auth/forgot-password', { email }, 'Unable to send verification code');
    return true;
  }

  async confirmForgotPassword(email: string, code: string, newPassword: string) {
    await this.postJson('/auth/reset-password', { email, code, newPassword }, 'Unable to reset password');
    return true;
  }

  async googleLogin() {
    // Re-configure Amplify with the correct current origin right before redirecting
    // This ensures the redirect_uri matches whether running on localhost or CloudFront
    const { Amplify } = await import('aws-amplify');
    const currentOrigin = window.location.origin;
    // Values are injected at build time by webpack DefinePlugin from frontend/packages/host/.env
    const cognitoClientId = process.env.COGNITO_CLIENT_ID || '';
    const cognitoUserPoolId = process.env.COGNITO_USER_POOL_ID || '';
    const cognitoDomain = (process.env.COGNITO_DOMAIN || '').replace(/^https?:\/\//, '');
    if (!cognitoClientId || !cognitoUserPoolId || !cognitoDomain) {
      throw new Error('Google sign-in is not configured. Set COGNITO_CLIENT_ID, COGNITO_USER_POOL_ID and COGNITO_DOMAIN in frontend/packages/host/.env.');
    }

    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: cognitoUserPoolId,
          userPoolClientId: cognitoClientId,
          loginWith: {
            oauth: {
              domain: cognitoDomain,
              scopes: ['openid', 'email', 'profile'],
              redirectSignIn: [`${currentOrigin}/`],
              redirectSignOut: [`${currentOrigin}/`],
              responseType: 'code',
            },
          },
        },
      },
    });

    await signInWithRedirect({ provider: 'Google' });
  }

  async oauthLogin(email: string) {
    const res = await fetch(`${this.baseUrl}/auth/oauth-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, idToken: sessionStorage.getItem('hrms.idToken') || undefined }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'OAuth authentication failed');
    }

    const payload = await res.json();
    sessionStorage.setItem('hrms.user', JSON.stringify(payload.user));
    window.dispatchEvent(new CustomEvent('hrms:auth-session', { detail: payload.user }));
    redirectStandaloneAuthToHost();
    return payload.user;
  }
}

export default new AuthService();