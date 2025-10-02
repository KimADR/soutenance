"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MouvementsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
let MouvementsService = class MouvementsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    validateId(id) {
        if (!Number.isFinite(id) || !Number.isInteger(id) || id <= 0)
            throw new common_1.BadRequestException('id invalide');
        if (id > 2147483647 || id < -2147483648)
            throw new common_1.BadRequestException('id hors plage valide');
    }
    async list() {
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
            type: r.type === 'CREDIT' ? 'CREDIT' : r.type === 'TAXPAIMENT' ? 'TAXPAIMENT' : 'DEBIT',
            description: r.description,
            reference: r.reference,
            estPaiementImpot: r.estPaiementImpot,
            attachments: r.attachments,
            createdAt: r.createdAt instanceof Date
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
    async createFromBody(body) {
        const entrepriseId = Number(body['entrepriseId'] ?? body['entreprise_id']);
        if (!entrepriseId)
            throw new common_1.BadRequestException('entrepriseId requis');
        const exists = await this.prisma.entreprise.findUnique({
            where: { id: entrepriseId },
        });
        if (!exists)
            throw new common_1.NotFoundException('Entreprise introuvable');
        const rawType = typeof body['type'] === 'string' ? body['type'] : '';
        const typeStr = rawType === 'TAXPAIMENT'
            ? 'TAXPAIMENT'
            : rawType === 'RECETTE' || rawType === 'CREDIT'
                ? 'CREDIT'
                : 'DEBIT';
        const amountRaw = body['montant'] ?? body['amount'];
        const amountNum = Number(amountRaw);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        const amountToStore = String(Number(amountSigned).toFixed(2));
        const description = typeof body['description'] === 'string' ? body['description'] : null;
        const reference = typeof body['reference'] === 'string' ? body['reference'] : null;
        const estPaiementImpot = !!(body['est_paiement_impot'] ?? body['estPaiementImpot']);
        const created = await this.prisma.mouvement.create({
            data: {
                entrepriseId,
                amount: amountToStore,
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
            type: created.type === 'CREDIT'
                ? 'CREDIT'
                : created.type === 'TAXPAIMENT'
                    ? 'TAXPAIMENT'
                    : 'DEBIT',
            description: created.description,
            reference: created.reference,
            estPaiementImpot: created.estPaiementImpot,
            attachments: created.attachments,
            createdAt: created.createdAt instanceof Date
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
    async createFromMultipart(rawBody, files) {
        if (!files || files.length === 0)
            throw new common_1.BadRequestException('Au moins une pièce justificative est requise');
        let payload = {};
        if (typeof rawBody?.payload === 'string') {
            try {
                payload = JSON.parse(String(rawBody.payload));
            }
            catch {
                payload = rawBody;
            }
        }
        else {
            payload = rawBody;
        }
        const entrepriseId = Number(payload['entreprise_id'] ??
            payload['entrepriseId'] ??
            rawBody['entreprise_id'] ??
            rawBody['entrepriseId']);
        if (!entrepriseId)
            throw new common_1.BadRequestException('entrepriseId requis');
        const exists = await this.prisma.entreprise.findUnique({
            where: { id: entrepriseId },
        });
        if (!exists)
            throw new common_1.NotFoundException('Entreprise introuvable');
        const typeRaw = typeof payload['type'] === 'string' ? payload['type'] : '';
        const typeStr = typeRaw === 'TAXPAIMENT'
            ? 'TAXPAIMENT'
            : typeRaw === 'RECETTE' || typeRaw === 'CREDIT'
                ? 'CREDIT'
                : 'DEBIT';
        const amountNum = Number(payload['montant'] ?? payload['amount']);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        const amountToStore = String(Number(amountSigned).toFixed(2));
        const attachmentsMeta = files.map((f) => {
            if (!f || !f.buffer)
                throw new common_1.BadRequestException('Fichier invalide ou corrompu');
            const buffer = f.buffer;
            const mime = f.mimetype ?? 'application/octet-stream';
            const base64 = buffer.toString('base64');
            const dataUrl = `data:${mime};base64,${base64}`;
            return {
                filename: f.originalname,
                mimeType: mime,
                data: dataUrl,
            };
        });
        const description = typeof payload['description'] === 'string'
            ? payload['description']
            : null;
        const reference = typeof payload['reference'] === 'string' ? payload['reference'] : null;
        const estPaiementImpot = !!payload['est_paiement_impot'];
        try {
            const created = await this.prisma.mouvement.create({
                data: {
                    entrepriseId,
                    amount: amountToStore,
                    type: typeStr,
                    description: description ?? undefined,
                    reference: reference ?? undefined,
                    estPaiementImpot: estPaiementImpot ?? undefined,
                    attachments: attachmentsMeta,
                },
            });
            const createdRow = created;
            return {
                id: Number(createdRow.id),
                amount: String(createdRow.amount),
                type: createdRow.type === 'CREDIT'
                    ? 'CREDIT'
                    : createdRow.type === 'TAXPAIMENT'
                        ? 'TAXPAIMENT'
                        : 'DEBIT',
                description: createdRow.description,
                reference: createdRow.reference,
                estPaiementImpot: createdRow.estPaiementImpot,
                attachments: createdRow.attachments,
                createdAt: createdRow.createdAt instanceof Date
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
        }
        catch (err) {
            const e = err;
            console.error('[mouvements.createFromMultipart] prisma create failed', e.stack ?? e.message ?? String(err));
            console.error('[mouvements.createFromMultipart] payload sample:', {
                entrepriseId,
                typeStr,
                amountNum,
                description: String(description).slice(0, 200),
            });
            console.error('[mouvements.createFromMultipart] files sample:', files.map((f) => ({
                name: f.originalname,
                size: f.size,
                mimetype: f.mimetype,
            })));
            const message = e?.message ?? String(err);
            throw new common_1.BadRequestException(message);
        }
    }
    async update(id, body = {}) {
        this.validateId(id);
        const exists = await this.prisma.mouvement.findUnique({ where: { id } });
        if (!exists)
            throw new common_1.NotFoundException('Mouvement introuvable');
        const rawType = typeof body['type'] === 'string' ? body['type'] : '';
        const typeStr = rawType === 'TAXPAIMENT'
            ? 'TAXPAIMENT'
            : rawType === 'RECETTE' || rawType === 'CREDIT'
                ? 'CREDIT'
                : 'DEBIT';
        const amountRaw = body['montant'] ?? body['amount'] ?? exists.amount;
        const amountNum = Number(amountRaw);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        const amountToStore = String(Number(amountSigned).toFixed(2));
        const description = typeof body['description'] === 'string'
            ? body['description']
            : exists.description;
        const reference = typeof body['reference'] === 'string'
            ? body['reference']
            : exists.reference;
        const estPaiementImpot = !!(body['est_paiement_impot'] ??
            body['estPaiementImpot'] ??
            exists.estPaiementImpot);
        const newEntrepriseIdRaw = body['entrepriseId'] ?? body['entreprise_id'];
        let entrepriseIdToSet = undefined;
        if (typeof newEntrepriseIdRaw !== 'undefined') {
            const eid = Number(newEntrepriseIdRaw);
            if (!Number.isFinite(eid) || !Number.isInteger(eid) || eid <= 0)
                throw new common_1.BadRequestException('entrepriseId invalide');
            const entExists = await this.prisma.entreprise.findUnique({
                where: { id: eid },
            });
            if (!entExists)
                throw new common_1.NotFoundException('Entreprise introuvable');
            entrepriseIdToSet = eid;
        }
        const updated = await this.prisma.mouvement.update({
            where: { id },
            data: {
                amount: amountToStore,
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
            type: updated.type === 'CREDIT'
                ? 'CREDIT'
                : updated.type === 'TAXPAIMENT'
                    ? 'TAXPAIMENT'
                    : 'DEBIT',
            description: updated.description,
            reference: updated.reference,
            estPaiementImpot: updated.estPaiementImpot,
            attachments: updated.attachments,
            createdAt: updated.createdAt instanceof Date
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
    async remove(id) {
        this.validateId(id);
        const exists = await this.prisma.mouvement.findUnique({ where: { id } });
        if (!exists)
            throw new common_1.NotFoundException('Mouvement introuvable');
        await this.prisma.mouvement.delete({ where: { id } });
        return { id };
    }
    async updateFromMultipart(id, rawBody, files) {
        this.validateId(id);
        let payload = {};
        if (typeof rawBody?.payload === 'string') {
            try {
                payload = JSON.parse(String(rawBody.payload));
            }
            catch {
                payload = Object.assign({}, rawBody);
            }
        }
        else {
            payload = rawBody;
        }
        const exists = await this.prisma.mouvement.findUnique({ where: { id } });
        if (!exists)
            throw new common_1.NotFoundException('Mouvement introuvable');
        const rawType = typeof payload['type'] === 'string' ? payload['type'] : '';
        const typeStr = rawType === 'TAXPAIMENT'
            ? 'TAXPAIMENT'
            : rawType === 'RECETTE' || rawType === 'CREDIT'
                ? 'CREDIT'
                : 'DEBIT';
        const amountRaw = payload['montant'] ?? payload['amount'] ?? exists.amount;
        const amountNum = Number(amountRaw);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        const amountToStore = String(Number(amountSigned).toFixed(2));
        const attachmentsMeta = files.map((f) => {
            if (!f || !f.buffer)
                throw new common_1.BadRequestException('Fichier invalide ou corrompu');
            const buffer = f.buffer;
            const mime = f.mimetype ?? 'application/octet-stream';
            const base64 = buffer.toString('base64');
            const dataUrl = `data:${mime};base64,${base64}`;
            return {
                filename: f.originalname,
                mimeType: mime,
                data: dataUrl,
            };
        });
        const description = typeof payload['description'] === 'string'
            ? payload['description']
            : exists.description;
        const reference = typeof payload['reference'] === 'string'
            ? payload['reference']
            : exists.reference;
        const estPaiementImpot = !!(payload['est_paiement_impot'] ??
            payload['estPaiementImpot'] ??
            exists.estPaiementImpot);
        const newEntrepriseIdRaw = payload['entrepriseId'] ??
            payload['entreprise_id'] ??
            rawBody['entrepriseId'] ??
            rawBody['entreprise_id'];
        let entrepriseIdToSet = undefined;
        if (typeof newEntrepriseIdRaw !== 'undefined') {
            const eid = Number(newEntrepriseIdRaw);
            if (!Number.isFinite(eid) || !Number.isInteger(eid) || eid <= 0)
                throw new common_1.BadRequestException('entrepriseId invalide');
            const entExists = await this.prisma.entreprise.findUnique({
                where: { id: eid },
            });
            if (!entExists)
                throw new common_1.NotFoundException('Entreprise introuvable');
            entrepriseIdToSet = eid;
        }
        const updated = await this.prisma.mouvement.update({
            where: { id },
            data: {
                amount: amountToStore,
                type: typeStr,
                description: description ?? undefined,
                reference: reference ?? undefined,
                estPaiementImpot: estPaiementImpot ?? undefined,
                attachments: attachmentsMeta,
                entrepriseId: entrepriseIdToSet ?? undefined,
            },
            include: {
                entreprise: { select: { id: true, name: true, siret: true } },
            },
        });
        return {
            id: Number(updated.id),
            amount: String(updated.amount),
            type: updated.type === 'CREDIT'
                ? 'CREDIT'
                : updated.type === 'TAXPAIMENT'
                    ? 'TAXPAIMENT'
                    : 'DEBIT',
            description: updated.description,
            reference: updated.reference,
            estPaiementImpot: updated.estPaiementImpot,
            attachments: updated.attachments,
            createdAt: updated.createdAt instanceof Date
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
};
exports.MouvementsService = MouvementsService;
exports.MouvementsService = MouvementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], MouvementsService);
//# sourceMappingURL=mouvements.service.js.map