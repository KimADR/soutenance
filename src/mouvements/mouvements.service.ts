import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma.service'

@Injectable()
export class MouvementsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.mouvement.findMany({
      select: { id: true, amount: true, type: true, description: true, reference: true, estPaiementImpot: true, attachments: true, createdAt: true, entrepriseId: true, userId: true, entreprise: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    })
  }

  async createFromBody(body: any) {
    const entrepriseId = Number(body.entrepriseId)
    if (!entrepriseId) throw new BadRequestException('entrepriseId requis')
    const exists = await this.prisma.entreprise.findUnique({ where: { id: entrepriseId } })
    if (!exists) throw new NotFoundException('Entreprise introuvable')
    const signType = String(body.type)
    const amountNum = Number(body.amount)
    if (!['CREDIT', 'DEBIT'].includes(signType)) throw new BadRequestException('type invalide')
    const amountSigned = signType === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum)
  const created = await (this.prisma as any).mouvement.create({ data: { entrepriseId, amount: amountSigned as any, type: signType as any, description: body.description, estPaiementImpot: !!body.estPaiementImpot, reference: body.reference } })
  return created
  }

  async createFromMultipart(rawBody: any, files: any[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Au moins une pièce justificative est requise')
    }

    let payload: any = {}
    try {
      payload = rawBody?.payload ? JSON.parse(String(rawBody.payload)) : rawBody
    } catch (e) {
      // If parsing fails, fallback to rawBody as object
      payload = rawBody
    }

    const entrepriseId = Number(payload.entreprise_id ?? payload.entrepriseId)
    if (!entrepriseId) throw new BadRequestException('entrepriseId requis')
    const exists = await this.prisma.entreprise.findUnique({ where: { id: entrepriseId } })
    if (!exists) throw new NotFoundException('Entreprise introuvable')

    const typeStr = (payload.type === 'RECETTE' || payload.type === 'CREDIT') ? 'CREDIT' : (payload.type === 'DEPENSE' || payload.type === 'DEBIT') ? 'DEBIT' : payload.type
    if (!['CREDIT', 'DEBIT'].includes(typeStr)) throw new BadRequestException('type invalide')

    const amountNum = Number(payload.montant ?? payload.amount)
    if (Number.isNaN(amountNum) || amountNum <= 0) throw new BadRequestException('amount must be a positive number')

    const amountSigned = typeStr === 'DEBIT' ? -Math.abs(amountNum) : Math.abs(amountNum)

    // create mouvement
    const attachmentsMeta = files.map((f) => ({ filename: f.originalname, path: f.path }))

    const created = await (this.prisma as any).mouvement.create({
      data: {
        entrepriseId,
        amount: amountSigned as any,
        type: typeStr as any,
        description: payload.description ?? undefined,
        reference: payload.reference ?? undefined,
        estPaiementImpot: !!payload.est_paiement_impot,
        attachments: attachmentsMeta,
      },
    })

    return created
  }
}
