import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
  // Use ISO string for canonical timestamp shape returned by API
  createdAt: string;
  entrepriseId: number;
  userId: number | null;
  entreprise: { id: number; name: string } | null;
  entrepriseNif?: string | null;
};

@Injectable()
export class MouvementsService {
  constructor(private readonly prisma: PrismaService) {}

  // Validate id is a safe 32-bit integer for the DB
  private validateId(id: number) {
    if (!Number.isFinite(id) || !Number.isInteger(id) || id <= 0)
      throw new BadRequestException('id invalide');
    // 32-bit signed int range
    if (id > 2147483647 || id < -2147483648)
      throw new BadRequestException('id hors plage valide');
  }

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
        entreprise: {
          select: { id: true, name: true, siret: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: Number(r.id),
      amount: String(r.amount),
      type:
        r.type === 'CREDIT' ? 'CREDIT' : r.type === 'TAXPAIMENT' ? 'TAXPAIMENT' : 'DEBIT',
      description: r.description,
      reference: r.reference,
      estPaiementImpot: r.estPaiementImpot,
      attachments: r.attachments as Prisma.InputJsonValue | null,
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : String(r.createdAt),
      entrepriseId: Number(r.entrepriseId),
      userId: r.userId === null ? null : Number(r.userId),
      entreprise: r.entreprise
        ? { id: Number(r.entreprise.id), name: r.entreprise.name }
        : null,
      entrepriseNif: r.entreprise?.siret ?? null,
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
      rawType === 'TAXPAIMENT'
        ? 'TAXPAIMENT'
        : rawType === 'RECETTE' || rawType === 'CREDIT'
        ? 'CREDIT'
        : 'DEBIT';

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
      include: {
        entreprise: { select: { id: true, name: true, siret: true } },
      },
    });

    return {
      id: Number(created.id),
      amount: String(created.amount),
      type:
        (created.type as MouvementType) === 'CREDIT'
          ? 'CREDIT'
          : (created.type as MouvementType) === 'TAXPAIMENT'
          ? 'TAXPAIMENT'
          : 'DEBIT',
      description: created.description,
      reference: created.reference,
      estPaiementImpot: created.estPaiementImpot,
      attachments: created.attachments as Prisma.InputJsonValue | null,
      createdAt:
        created.createdAt instanceof Date
          ? created.createdAt.toISOString()
          : String(created.createdAt),
      entrepriseId: Number(created.entrepriseId),
      userId: created.userId === null ? null : Number(created.userId),
      entreprise: created.entreprise
        ? { id: Number(created.entreprise.id), name: created.entreprise.name }
        : null,
      entrepriseNif: created.entreprise?.siret ?? null,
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
      typeRaw === 'TAXPAIMENT'
        ? 'TAXPAIMENT'
        : typeRaw === 'RECETTE' || typeRaw === 'CREDIT'
        ? 'CREDIT'
        : 'DEBIT';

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
        id: Number(createdRow.id),
        amount: String(createdRow.amount),
        type:
          createdRow.type === 'CREDIT'
            ? 'CREDIT'
            : createdRow.type === 'TAXPAIMENT'
            ? 'TAXPAIMENT'
            : 'DEBIT',
        description: createdRow.description,
        reference: createdRow.reference,
        estPaiementImpot: createdRow.estPaiementImpot,
        attachments: createdRow.attachments as Prisma.InputJsonValue | null,
        createdAt:
          createdRow.createdAt instanceof Date
            ? createdRow.createdAt.toISOString()
            : String(createdRow.createdAt),
        entrepriseId: Number(createdRow.entrepriseId),
        userId: createdRow.userId === null ? null : Number(createdRow.userId),
        entreprise: createdRow.entreprise
          ? {
              id: Number(createdRow.entreprise.id),
              name: createdRow.entreprise.name,
            }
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

  async update(
    id: number,
    body: Record<string, unknown> = {},
  ): Promise<MouvementListItem> {
    this.validateId(id);
    const exists = await this.prisma.mouvement.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Mouvement introuvable');

    const rawType = typeof body['type'] === 'string' ? body['type'] : '';
    const typeStr: MouvementType =
      rawType === 'TAXPAIMENT'
        ? 'TAXPAIMENT'
        : rawType === 'RECETTE' || rawType === 'CREDIT'
        ? 'CREDIT'
        : 'DEBIT';

    const amountRaw = body['montant'] ?? body['amount'] ?? exists.amount;
    const amountNum = Number(amountRaw);
    if (Number.isNaN(amountNum) || amountNum <= 0)
      throw new BadRequestException('amount must be a positive number');
    const amountSigned =
      typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
    const amountToStore = String(Number(amountSigned).toFixed(2));

    const description =
      typeof body['description'] === 'string'
        ? body['description']
        : exists.description;
    const reference =
      typeof body['reference'] === 'string'
        ? body['reference']
        : exists.reference;
    const estPaiementImpot = !!(
      body['est_paiement_impot'] ??
      body['estPaiementImpot'] ??
      exists.estPaiementImpot
    );

    // If client wants to change the entreprise for this mouvement, validate it
    const newEntrepriseIdRaw = body['entrepriseId'] ?? body['entreprise_id'];
    let entrepriseIdToSet: number | undefined = undefined;
    if (typeof newEntrepriseIdRaw !== 'undefined') {
      const eid = Number(newEntrepriseIdRaw);
      if (!Number.isFinite(eid) || !Number.isInteger(eid) || eid <= 0)
        throw new BadRequestException('entrepriseId invalide');
      const entExists = await this.prisma.entreprise.findUnique({
        where: { id: eid },
      });
      if (!entExists) throw new NotFoundException('Entreprise introuvable');
      entrepriseIdToSet = eid;
    }

    const updated = await this.prisma.mouvement.update({
      where: { id },
      data: {
        amount: amountToStore as unknown as Prisma.Decimal,
        type: typeStr,
        description: description ?? undefined,
        reference: reference ?? undefined,
        estPaiementImpot: estPaiementImpot ?? undefined,
        entrepriseId: entrepriseIdToSet ?? undefined,
      },
      include: {
        entreprise: { select: { id: true, name: true, siret: true } },
      },
    });

    return {
      id: Number(updated.id),
      amount: String(updated.amount),
      type:
        (updated.type as MouvementType) === 'CREDIT'
          ? 'CREDIT'
          : (updated.type as MouvementType) === 'TAXPAIMENT'
          ? 'TAXPAIMENT'
          : 'DEBIT',
      description: updated.description,
      reference: updated.reference,
      estPaiementImpot: updated.estPaiementImpot,
      attachments: updated.attachments as Prisma.InputJsonValue | null,
      createdAt:
        updated.createdAt instanceof Date
          ? updated.createdAt.toISOString()
          : String(updated.createdAt),
      entrepriseId: Number(updated.entrepriseId),
      userId: updated.userId === null ? null : Number(updated.userId),
      entreprise: updated.entreprise
        ? { id: Number(updated.entreprise.id), name: updated.entreprise.name }
        : null,
      entrepriseNif: updated.entreprise?.siret ?? null,
    };
  }

  async remove(id: number): Promise<{ id: number }> {
    this.validateId(id);
    const exists = await this.prisma.mouvement.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Mouvement introuvable');
    await this.prisma.mouvement.delete({ where: { id } });
    return { id };
  }

  // Handle multipart update (when attachments are uploaded)
  async updateFromMultipart(
    id: number,
    rawBody: Record<string, unknown>,
    files: Express.Multer.File[],
  ): Promise<MouvementListItem> {
    this.validateId(id);
    // parse payload field if present
    let payload: Record<string, unknown> = {};
    if (typeof rawBody?.payload === 'string') {
      try {
        payload = JSON.parse(String(rawBody.payload)) as Record<
          string,
          unknown
        >;
      } catch {
        // fall back to a shallow copy of rawBody
        payload = Object.assign({}, rawBody);
      }
    } else {
      payload = rawBody;
    }

    const exists = await this.prisma.mouvement.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Mouvement introuvable');

    const rawType = typeof payload['type'] === 'string' ? payload['type'] : '';
    const typeStr: MouvementType =
      rawType === 'TAXPAIMENT'
        ? 'TAXPAIMENT'
        : rawType === 'RECETTE' || rawType === 'CREDIT'
        ? 'CREDIT'
        : 'DEBIT';

    const amountRaw = payload['montant'] ?? payload['amount'] ?? exists.amount;
    const amountNum = Number(amountRaw);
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
        : exists.description;
    const reference =
      typeof payload['reference'] === 'string'
        ? payload['reference']
        : exists.reference;
    const estPaiementImpot = !!(
      payload['est_paiement_impot'] ??
      payload['estPaiementImpot'] ??
      exists.estPaiementImpot
    );

    // Allow changing entreprise via multipart payload
    const newEntrepriseIdRaw =
      payload['entrepriseId'] ??
      payload['entreprise_id'] ??
      rawBody['entrepriseId'] ??
      rawBody['entreprise_id'];
    let entrepriseIdToSet: number | undefined = undefined;
    if (typeof newEntrepriseIdRaw !== 'undefined') {
      const eid = Number(newEntrepriseIdRaw);
      if (!Number.isFinite(eid) || !Number.isInteger(eid) || eid <= 0)
        throw new BadRequestException('entrepriseId invalide');
      const entExists = await this.prisma.entreprise.findUnique({
        where: { id: eid },
      });
      if (!entExists) throw new NotFoundException('Entreprise introuvable');
      entrepriseIdToSet = eid;
    }

    const updated = await this.prisma.mouvement.update({
      where: { id },
      data: {
        amount: amountToStore as unknown as Prisma.Decimal,
        type: typeStr,
        description: description ?? undefined,
        reference: reference ?? undefined,
        estPaiementImpot: estPaiementImpot ?? undefined,
        attachments: attachmentsMeta as Prisma.InputJsonValue,
        entrepriseId: entrepriseIdToSet ?? undefined,
      },
      include: {
        entreprise: { select: { id: true, name: true, siret: true } },
      },
    });

    return {
      id: Number(updated.id),
      amount: String(updated.amount),
      type:
        (updated.type as MouvementType) === 'CREDIT'
          ? 'CREDIT'
          : (updated.type as MouvementType) === 'TAXPAIMENT'
          ? 'TAXPAIMENT'
          : 'DEBIT',
      description: updated.description,
      reference: updated.reference,
      estPaiementImpot: updated.estPaiementImpot,
      attachments: updated.attachments as Prisma.InputJsonValue | null,
      createdAt:
        updated.createdAt instanceof Date
          ? updated.createdAt.toISOString()
          : String(updated.createdAt),
      entrepriseId: Number(updated.entrepriseId),
      userId: updated.userId === null ? null : Number(updated.userId),
      entreprise: updated.entreprise
        ? { id: Number(updated.entreprise.id), name: updated.entreprise.name }
        : null,
      entrepriseNif: updated.entreprise?.siret ?? null,
    };
  }
}
