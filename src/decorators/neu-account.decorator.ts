import { IS_NEU_ACCOUNT } from '@/constants/app.constant';
import { SetMetadata } from '@nestjs/common';

export const NeuAccount = () => SetMetadata(IS_NEU_ACCOUNT, true);
