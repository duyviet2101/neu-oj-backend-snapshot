import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorContestsController } from './administrator-contests.controller';

describe('AdministratorContestController', () => {
  let controller: AdministratorContestsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdministratorContestsController],
    }).compile();

    controller = module.get<AdministratorContestsController>(
      AdministratorContestsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
