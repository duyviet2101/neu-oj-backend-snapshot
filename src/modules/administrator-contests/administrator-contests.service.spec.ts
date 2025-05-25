import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorContestsService } from './administrator-contests.service';

describe('AdministratorContestService', () => {
  let service: AdministratorContestsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdministratorContestsService],
    }).compile();

    service = module.get<AdministratorContestsService>(
      AdministratorContestsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
