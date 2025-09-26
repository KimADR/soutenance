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
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
let ReportsService = class ReportsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(from, to) {
        const fromDate = from ? new Date(from) : null;
        const toDate = to ? new Date(to) : null;
        const rows = (await this.prisma.$queryRaw `
      SELECT m.id, e.name as entreprise, m."createdAt" as date, m.amount as amount, m.description as description
      FROM "Mouvement" m
      JOIN "Entreprise" e ON e.id = m."entrepriseId"
      WHERE (${fromDate} IS NULL OR m."createdAt" >= ${fromDate})
        AND (${toDate} IS NULL OR m."createdAt" <= ${toDate})
      ORDER BY m."createdAt" DESC
      LIMIT 200
    `);
        return rows;
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map