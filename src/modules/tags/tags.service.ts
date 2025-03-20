import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Tag } from '@/schemas/tag.schema';
import { FilterQuery, Model } from 'mongoose';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { plainToInstance } from 'class-transformer';
import { TagResDto } from './dto/tag-res.dto';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';

@Injectable()
export class TagsService {
  private readonly logger = new Logger(TagsService.name);
  private tagsCache: { [key: string]: TagResDto } = {};
  private allTagsCache: TagResDto[] | null = null;
  private readonly CACHE_TTL = 60 * 60 * 1000; // 1 hour in milliseconds
  private lastCacheRefresh = 0;

  constructor(@InjectModel(Tag.name) private readonly tagModel: Model<Tag>) {}

  /**
   * Create a new tag
   */
  async create(createTagDto: CreateTagDto): Promise<TagResDto> {
    try {
      // Check if tag with the same name already exists
      const existingTag = await this.tagModel.findOne({
        name: createTagDto.name.toLowerCase().trim(),
      });

      if (existingTag) {
        throw new ValidationException(ErrorCode.TAG_ALREADY_EXISTS);
      }

      // Create new tag
      const newTag = new this.tagModel({
        ...createTagDto,
        name: createTagDto.name.toLowerCase().trim(),
      });

      await newTag.save();

      // Invalidate cache
      this.invalidateCache();

      return plainToInstance(
        TagResDto,
        newTag.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(`Error creating tag: ${error.message}`, error.stack);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Find all tags (with caching)
   */
  async findAll(): Promise<TagResDto[]> {
    try {
      // Return from cache if valid
      if (
        this.allTagsCache &&
        Date.now() - this.lastCacheRefresh < this.CACHE_TTL
      ) {
        return this.allTagsCache;
      }

      const tags = await this.tagModel.find().sort({ name: 1 }).lean();

      const tagDtos = plainToInstance(TagResDto, tags, {
        enableCircularCheck: true,
      });

      // Update cache
      this.allTagsCache = tagDtos;
      this.lastCacheRefresh = Date.now();

      // Also update individual tag cache
      tags.forEach((tag) => {
        this.tagsCache[tag._id.toString()] = plainToInstance(TagResDto, tag, {
          enableCircularCheck: true,
        });
      });

      return tagDtos;
    } catch (error) {
      this.logger.error(`Error finding tags: ${error.message}`, error.stack);
      return [];
    }
  }

  /**
   * Find one tag by ID (with caching)
   */
  async findOne(id: string): Promise<TagResDto> {
    try {
      // Check cache first
      if (
        this.tagsCache[id] &&
        Date.now() - this.lastCacheRefresh < this.CACHE_TTL
      ) {
        return this.tagsCache[id];
      }

      const tag = await this.tagModel.findById(id);

      if (!tag) {
        throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
      }

      const tagDto = plainToInstance(
        TagResDto,
        tag.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );

      // Update cache
      this.tagsCache[id] = tagDto;

      return tagDto;
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(`Error finding tag: ${error.message}`, error.stack);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Update a tag
   */
  async update(id: string, updateTagDto: UpdateTagDto): Promise<TagResDto> {
    try {
      // Check if tag exists
      const existingTag = await this.tagModel.findById(id);
      if (!existingTag) {
        throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
      }

      // Check if name is taken (if name is being updated)
      if (updateTagDto.name && updateTagDto.name !== existingTag.name) {
        const nameExists = await this.tagModel.findOne({
          name: updateTagDto.name.toLowerCase().trim(),
          _id: { $ne: id },
        });

        if (nameExists) {
          throw new ValidationException(ErrorCode.TAG_ALREADY_EXISTS);
        }
      }

      // Update tag
      const updatedTag = await this.tagModel.findByIdAndUpdate(
        id,
        {
          ...updateTagDto,
          ...(updateTagDto.name && {
            name: updateTagDto.name.toLowerCase().trim(),
          }),
        },
        { new: true },
      );

      // Invalidate cache
      this.invalidateCache();

      return plainToInstance(
        TagResDto,
        updatedTag.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(`Error updating tag: ${error.message}`, error.stack);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Remove a tag
   */
  async remove(id: string): Promise<void> {
    try {
      const result = await this.tagModel.findByIdAndDelete(id);

      if (!result) {
        throw new ValidationException(ErrorCode.TAG_NOT_FOUND);
      }

      // Invalidate cache
      this.invalidateCache();
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(`Error removing tag: ${error.message}`, error.stack);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Search for tags by name (auto-complete functionality)
   */
  async search(query: string): Promise<TagResDto[]> {
    try {
      if (!query || query.trim().length < 2) {
        return [];
      }

      const filter: FilterQuery<Tag> = {
        $text: { $search: query.toLowerCase().trim() },
      };

      const tags = await this.tagModel
        .find(filter)
        .sort({ score: { $meta: 'textScore' } })
        .limit(10)
        .lean();

      return plainToInstance(TagResDto, tags, { enableCircularCheck: true });
    } catch (error) {
      this.logger.error(`Error searching tags: ${error.message}`, error.stack);
      return [];
    }
  }

  /**
   * Invalidate tag caches
   */
  private invalidateCache(): void {
    this.allTagsCache = null;
    this.tagsCache = {};
  }
}
