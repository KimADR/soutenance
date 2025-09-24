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
    async list() {
        return this.prisma.mouvement.findMany({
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
        const rawType = String((body['type'] ?? ''));
        const typeStr = rawType === 'RECETTE' || rawType === 'CREDIT'
            ? 'CREDIT'
            : rawType === 'DEPENSE' || rawType === 'DEBIT' || rawType === 'PAIEMENT'
                ? 'DEBIT'
                : rawType;
        if (!['CREDIT', 'DEBIT'].includes(typeStr))
            throw new common_1.BadRequestException('type invalide');
        const amountNum = Number(body['montant'] ?? body['amount']);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        const amountToStore = String(Number(amountSigned).toFixed(2));
        const created = await this.prisma.mouvement.create({
            data: {
                entrepriseId,
                amount: amountToStore,
                type: typeStr,
                description: body['description'] ?? undefined,
                estPaiementImpot: !!(body['est_paiement_impot'] ?? body['estPaiementImpot']),
                reference: body['reference'] ?? undefined,
            },
        });
        return created;
    }
    async createFromMultipart(rawBody, files) {
        if (!files || files.length === 0) {
            throw new common_1.BadRequestException('Au moins une pièce justificative est requise');
        }
        let payload = {};
        try {
            if (typeof rawBody?.payload === 'string') {
                payload = JSON.parse(String(rawBody.payload));
            }
            else {
                payload = rawBody;
            }
        }
        catch (e) {
            console.warn('[mouvements.createFromMultipart] payload JSON parse failed, using rawBody', String(rawBody?.payload ?? '').slice(0, 200));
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
        const typeRaw = String((payload['type'] ?? ''));
        const typeStr = typeRaw === 'RECETTE' || typeRaw === 'CREDIT'
            ? 'CREDIT'
            : typeRaw === 'DEPENSE' || typeRaw === 'DEBIT' || typeRaw === 'PAIEMENT'
                ? 'DEBIT'
                : typeRaw;
        if (!['CREDIT', 'DEBIT'].includes(typeStr))
            throw new common_1.BadRequestException('type invalide');
        const amountNum = Number(payload['montant'] ?? payload['amount']);
        if (Number.isNaN(amountNum) || amountNum <= 0)
            throw new common_1.BadRequestException('amount must be a positive number');
        const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum);
        for (const f of files) {
            if (!f || !f.buffer) {
                console.error('[mouvements.createFromMultipart] missing file buffer for file:', f && f.originalname);
                throw new common_1.BadRequestException('Fichier invalide ou corrompu');
            }
        }
        const attachmentsMeta = files.map((f) => {
            const buffer = f.buffer;
            const mime = f.mimetype || 'application/octet-stream';
            const base64 = buffer.toString('base64');
            const dataUrl = `data:${mime};base64,${base64}`;
            return {
                filename: f.originalname,
                mimeType: mime,
                data: dataUrl,
            };
        });
        const amountToStore = String(Number(amountSigned).toFixed(2));
        try {
            const created = await this.prisma.mouvement.create({
                data: {
                    entrepriseId,
                    amount: amountToStore,
                    type: typeStr,
                    description: payload['description'] ?? undefined,
                    reference: payload['reference'] ?? undefined,
                    estPaiementImpot: !!payload['est_paiement_impot'],
                    attachments: attachmentsMeta,
                },
            });
            return created;
        }
        catch (err) {
            console.error('[mouvements.createFromMultipart] prisma create failed', err?.stack ?? err);
            try {
                console.error('[mouvements.createFromMultipart] payload:', {
                    entrepriseId,
                    typeStr,
                    amountNum,
                    description: String(payload?.description).slice(0, 200),
                });
            }
            catch (e) { }
            try {
                console.error('[mouvements.createFromMultipart] files:', files.map((f) => ({
                    name: f.originalname,
                    size: f.size,
                    mimetype: f.mimetype,
                })));
            }
            catch (e) { }
            throw err;
        }
    }
};
exports.MouvementsService = MouvementsService;
exports.MouvementsService = MouvementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], MouvementsService);
//# sourceMappingURL=mouvements.service.js.map