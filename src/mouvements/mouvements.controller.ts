import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { MouvementsService } from './mouvements.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Request } from 'express';

@Controller('api/mouvements')
export class MouvementsController {
  constructor(private readonly service: MouvementsService) {}

  @Get()
  list(): Promise<any> {
    return this.service.list();
  }

  @Post()
  @UseInterceptors(
    FilesInterceptor('attachments', 10, {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
    }),
  )
  async create(
    @Req() req: Request,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<any> {
    try {
      // Diagnostic logging (trim for safety)
      try {
        const rb = (req.body ?? {}) as Record<string, unknown>;
        console.debug(
          '[mouvements.create] body keys:',
          Object.keys(rb).slice(0, 20),
        );
        console.debug(
          '[mouvements.create] files count:',
          Array.isArray(files) ? files.length : 0,
        );
        if (Array.isArray(files)) {
          console.debug(
            '[mouvements.create] files sample:',
            files.slice(0, 3).map((f) => ({
              originalname: f.originalname,
              size: f.size,
              mimetype: f.mimetype,
              hasBuffer: !!(f as Express.Multer.File & { buffer?: Buffer })
                .buffer,
            })),
          );
        }
      } catch {
        // ignore diagnostic logging errors
      }

      // If multipart/form-data, files will be present
      if (files && files.length > 0) {
        return await this.service.createFromMultipart(
          req.body as Record<string, unknown>,
          files,
        );
      }

      // Otherwise expect JSON body
      return await this.service.createFromBody(body);
    } catch (err: unknown) {
      try {
        const stack = (err as { stack?: string })?.stack ?? String(err);
        console.error('[mouvements.create] error:', stack);
      } catch {
        // ignore
      }
      throw err;
    }
  }
}
