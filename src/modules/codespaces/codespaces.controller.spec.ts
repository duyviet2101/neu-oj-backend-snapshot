import { Test, TestingModule } from '@nestjs/testing';
import { CodespacesController } from './codespaces.controller';

describe('CodespacesController', () => {
  let controller: CodespacesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CodespacesController],
    }).compile();

    controller = module.get<CodespacesController>(CodespacesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
