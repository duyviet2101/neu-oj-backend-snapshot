import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorProblemsController } from './administrator-problems.controller';

describe('AdministratorProblemsController', () => {
  let controller: AdministratorProblemsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdministratorProblemsController],
    }).compile();

    controller = module.get<AdministratorProblemsController>(
      AdministratorProblemsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
