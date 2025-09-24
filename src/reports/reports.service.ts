import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
// Prisma types not needed here

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(from?: string, to?: string) {
    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;
    const rows = (await this.prisma.$queryRaw<
      Array<{
        id: number;
        entreprise: string;
        date: Date;
        amount: string;
        description: string | null;
      }>
    >`
      SELECT m.id, e.name as entreprise, m."createdAt" as date, m.amount as amount, m.description as description
      FROM "Mouvement" m
      JOIN "Entreprise" e ON e.id = m."entrepriseId"
      WHERE (${fromDate} IS NULL OR m."createdAt" >= ${fromDate})
        AND (${toDate} IS NULL OR m."createdAt" <= ${toDate})
      ORDER BY m."createdAt" DESC
      LIMIT 200
    `) as Array<{
      id: number;
      entreprise: string;
      date: Date;
      amount: string;
      description: string | null;
    }>;
    return rows;
  }
}
