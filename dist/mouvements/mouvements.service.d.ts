import { PrismaService } from '../prisma.service';
import type { Prisma } from '@prisma/client';
type MouvementType = 'CREDIT' | 'DEBIT' | 'TAXPAIMENT';
type MouvementListItem = {
    id: number;
    amount: string;
    type: MouvementType;
    description: string | null;
    reference: string | null;
    estPaiementImpot: boolean | null;
    attachments: Prisma.InputJsonValue | null;
    createdAt: string;
    entrepriseId: number;
    userId: number | null;
    entreprise: {
        id: number;
        name: string;
    } | null;
    entrepriseNif?: string | null;
};
export declare class MouvementsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private validateId;
    list(): Promise<MouvementListItem[]>;
    createFromBody(body: Record<string, unknown>): Promise<MouvementListItem>;
    createFromMultipart(rawBody: Record<string, unknown>, files: Express.Multer.File[]): Promise<MouvementListItem>;
    update(id: number, body?: Record<string, unknown>): Promise<MouvementListItem>;
    remove(id: number): Promise<{
        id: number;
    }>;
    updateFromMultipart(id: number, rawBody: Record<string, unknown>, files: Express.Multer.File[]): Promise<MouvementListItem>;
}
export {};
