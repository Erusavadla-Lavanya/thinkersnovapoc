import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AidlcTaskStatus, AidlcWorkflow } from './aidlc.types';

export const AIDLC_REPOSITORY = Symbol('AIDLC_REPOSITORY');

export interface AidlcRepository {
  save(workflow: AidlcWorkflow): Promise<void>;
  get(id: string): Promise<AidlcWorkflow | null>;
  list(): Promise<AidlcWorkflow[]>;
}

/** In-memory store: used by unit tests. */
export class InMemoryAidlcRepository implements AidlcRepository {
  private readonly workflows = new Map<string, AidlcWorkflow>();

  async save(workflow: AidlcWorkflow) {
    this.workflows.set(workflow.id, structuredClone(workflow));
  }

  async get(id: string) {
    const wf = this.workflows.get(id);
    return wf ? structuredClone(wf) : null;
  }

  async list() {
    return Array.from(this.workflows.values()).map((wf) => structuredClone(wf));
  }
}

/** PostgreSQL-backed store: workflows survive restarts and are shared across instances. */
@Injectable()
export class PrismaAidlcRepository implements AidlcRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toWorkflow(row: any): AidlcWorkflow {
    return {
      id: row.id,
      title: row.title,
      requirement: row.requirement,
      requestedBy: row.requestedBy,
      status: row.status as AidlcTaskStatus,
      steps: row.steps as AidlcWorkflow['steps'],
      approvedBy: row.approvedBy ?? undefined,
      approvedAt: row.approvedAt ? row.approvedAt.toISOString() : undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async save(wf: AidlcWorkflow) {
    const data = {
      title: wf.title,
      requirement: wf.requirement,
      requestedBy: wf.requestedBy,
      status: wf.status,
      steps: wf.steps as any,
      approvedBy: wf.approvedBy ?? null,
      approvedAt: wf.approvedAt ? new Date(wf.approvedAt) : null,
    };
    await this.prisma.aidlcWorkflow.upsert({
      where: { id: wf.id },
      create: { id: wf.id, ...data },
      update: data,
    });
  }

  async get(id: string) {
    const row = await this.prisma.aidlcWorkflow.findUnique({ where: { id } });
    return row ? this.toWorkflow(row) : null;
  }

  async list() {
    const rows = await this.prisma.aidlcWorkflow.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((r) => this.toWorkflow(r));
  }
}
