import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import type { Prisma } from '@prisma/client';

type MouvementType = 'CREDIT' | 'DEBIT';

type MouvementListItem = {
  id: number;
  amount: string;
  type: MouvementType;
  description: string | null;
  reference: string | null;
  estPaiementImpot: boolean | null;
  attachments: Prisma.InputJsonValue | null;
  createdAt: Date;
  entrepriseId: number;
  userId: number | null;
  entreprise: { id: number; name: string } | null;
};

@Injectable()
export class MouvementsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<MouvementListItem[]> {
    const rows = await this.prisma.mouvement.findMany({
      select: {
        id: true,
        amount: true,
        type: true,
        description: true,
        reference: true,
        estPaiementImpot: true,
        attachments: true,
        createdAt: true,
        entrepriseId: true,
        userId: true,
        entreprise: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      amount: String(r.amount),
      type: r.type as MouvementType,
      description: r.description,
      reference: r.reference,
      estPaiementImpot: r.estPaiementImpot,
      attachments: r.attachments as Prisma.InputJsonValue | null,
      createdAt: r.createdAt,
      entrepriseId: r.entrepriseId,
      userId: r.userId,
      entreprise: r.entreprise
        ? { id: r.entreprise.id, name: r.entreprise.name }
        : null,
    }));
  }

  async createFromBody(
    body: Record<string, unknown>,
  ): Promise<MouvementListItem> {
    const entrepriseId = Number(body['entrepriseId'] ?? body['entreprise_id']);
    if (!entrepriseId) throw new BadRequestException('entrepriseId requis');

    const exists = await this.prisma.entreprise.findUnique({
      where: { id: entrepriseId },
    });
    if (!exists) throw new NotFoundException('Entreprise introuvable');

    const rawType = typeof body['type'] === 'string' ? body['type'] : '';
    const typeStr: MouvementType =
      rawType === 'RECETTE' || rawType === 'CREDIT' ? 'CREDIT' : 'DEBIT';

    const amountRaw = body['montant'] ?? body['amount'];
    const amountNum = Number(amountRaw);
    if (Number.isNaN(amountNum) || amountNum <= 0)
      throw new BadRequestException('amount must be a positive number');
    const amountSigned =
      typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
    const amountToStore = String(Number(amountSigned).toFixed(2));

    const description =
      typeof body['description'] === 'string' ? body['description'] : null;
    const reference =
      typeof body['reference'] === 'string' ? body['reference'] : null;
    const estPaiementImpot = !!(
      body['est_paiement_impot'] ?? body['estPaiementImpot']
    );

    const created = await this.prisma.mouvement.create({
      data: {
        entrepriseId,
        amount: amountToStore as unknown as Prisma.Decimal,
        type: typeStr,
        description: description ?? undefined,
        estPaiementImpot: estPaiementImpot ?? undefined,
        reference: reference ?? undefined,
      },
      include: { entreprise: { select: { id: true, name: true } } },
    });

    return {
      id: created.id,
      amount: String(created.amount),
      type: created.type as MouvementType,
      description: created.description,
      reference: created.reference,
      estPaiementImpot: created.estPaiementImpot,
      attachments: created.attachments as Prisma.InputJsonValue | null,
      createdAt: created.createdAt,
      entrepriseId: created.entrepriseId,
      userId: created.userId,
      entreprise: created.entreprise
        ? { id: created.entreprise.id, name: created.entreprise.name }
        : null,
    };
  }

  async createFromMultipart(
    rawBody: Record<string, unknown>,
    files: Express.Multer.File[],
  ): Promise<MouvementListItem> {
    if (!files || files.length === 0)
      throw new BadRequestException(
        'Au moins une pièce justificative est requise',
      );

    let payload: Record<string, unknown> = {};
    if (typeof rawBody?.payload === 'string') {
      try {
        payload = JSON.parse(String(rawBody.payload)) as Record<
          string,
          unknown
        >;
      } catch {
        payload = rawBody;
      }
    } else {
      payload = rawBody;
    }

    const entrepriseId = Number(
      payload['entreprise_id'] ??
        payload['entrepriseId'] ??
        rawBody['entreprise_id'] ??
        rawBody['entrepriseId'],
    );
    if (!entrepriseId) throw new BadRequestException('entrepriseId requis');

    const exists = await this.prisma.entreprise.findUnique({
      where: { id: entrepriseId },
    });
    if (!exists) throw new NotFoundException('Entreprise introuvable');

    const typeRaw = typeof payload['type'] === 'string' ? payload['type'] : '';
    const typeStr: MouvementType =
      typeRaw === 'RECETTE' || typeRaw === 'CREDIT' ? 'CREDIT' : 'DEBIT';

    const amountNum = Number(payload['montant'] ?? payload['amount']);
    if (Number.isNaN(amountNum) || amountNum <= 0)
      throw new BadRequestException('amount must be a positive number');
    const amountSigned =
      typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
    const amountToStore = String(Number(amountSigned).toFixed(2));

    const attachmentsMeta = files.map((f) => {
      if (!f || !f.buffer)
        throw new BadRequestException('Fichier invalide ou corrompu');
      const buffer = f.buffer;
      const mime = f.mimetype ?? 'application/octet-stream';
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${mime};base64,${base64}`;
      return {
        filename: f.originalname,
        mimeType: mime,
        data: dataUrl,
      } as unknown as Prisma.InputJsonValue;
    });

    const description =
      typeof payload['description'] === 'string'
        ? payload['description']
        : null;
    const reference =
      typeof payload['reference'] === 'string' ? payload['reference'] : null;
    const estPaiementImpot = !!payload['est_paiement_impot'];

    try {
      const created = await this.prisma.mouvement.create({
        data: {
          entrepriseId,
          amount: amountToStore as unknown as Prisma.Decimal,
          type: typeStr,
          description: description ?? undefined,
          reference: reference ?? undefined,
          estPaiementImpot: estPaiementImpot ?? undefined,
          attachments: attachmentsMeta as Prisma.InputJsonValue,
        },
      });

      const createdRow = created as unknown as {
        id: number;
        amount: Prisma.Decimal;
        type: MouvementType;
        description: string | null;
        reference: string | null;
        estPaiementImpot: boolean | null;
        attachments: Prisma.JsonValue | null;
        createdAt: Date;
        entrepriseId: number;
        userId: number | null;
        entreprise?: { id: number; name: string } | null;
      };

      return {
        id: createdRow.id,
        amount: String(createdRow.amount),
        type: createdRow.type,
        description: createdRow.description,
        reference: createdRow.reference,
        estPaiementImpot: createdRow.estPaiementImpot,
        attachments: createdRow.attachments as Prisma.InputJsonValue | null,
        createdAt: createdRow.createdAt,
        entrepriseId: createdRow.entrepriseId,
        userId: createdRow.userId,
        entreprise: createdRow.entreprise
          ? { id: createdRow.entreprise.id, name: createdRow.entreprise.name }
          : null,
      };
    } catch (err: unknown) {
      const e = err as { message?: string; stack?: string };
      console.error(
        '[mouvements.createFromMultipart] prisma create failed',
        e.stack ?? e.message ?? String(err),
      );
      console.error('[mouvements.createFromMultipart] payload sample:', {
        entrepriseId,
        typeStr,
        amountNum,
        description: String(description).slice(0, 200),
      });
      console.error(
        '[mouvements.createFromMultipart] files sample:',
        files.map((f) => ({
          name: f.originalname,
          size: f.size,
          mimetype: f.mimetype,
        })),
      );
      const message = e?.message ?? String(err);
      throw new BadRequestException(message);
    }
  }
}
