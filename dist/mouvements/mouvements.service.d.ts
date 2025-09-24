import { PrismaService } from '../prisma.service';
export declare class MouvementsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(): Promise<any>;
    createFromBody(body: Record<string, unknown>): Promise<any>;
    createFromMultipart(rawBody: Record<string, unknown>, files: Express.Multer.File[]): Promise<any>;
}
