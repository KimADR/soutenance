import { Body, Controller, Get, Post, Req, UseInterceptors, UploadedFiles, BadRequestException } from '@nestjs/common'
import { MouvementsService } from './mouvements.service'
import { FilesInterceptor } from '@nestjs/platform-express'
import { diskStorage } from 'multer'
import { extname } from 'path'
import { CreateMouvementDto } from './dto/create-mouvement.dto'

@Controller('api/mouvements')
export class MouvementsController {
  constructor(private readonly service: MouvementsService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Post()
  @UseInterceptors(
    FilesInterceptor('attachments', 10, {
      storage: diskStorage({
        destination: (req, file, cb) => {
          cb(null, './uploads/mouvements')
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9)
          const fileExt = extname(file.originalname)
          cb(null, `${file.fieldname}-${uniqueSuffix}${fileExt}`)
        },
      }),
    }),
  )
  async create(@Req() req: any, @Body() body: any, @UploadedFiles() files: any[]) {
    // If multipart/form-data, files will be present
    if (files && files.length > 0) {
      return this.service.createFromMultipart(req.body, files)
    }

    // Otherwise expect JSON body
    return this.service.createFromBody(body)
  }
}
