import { hash, compare } from 'bcrypt';

export const hashPassword = async (password: string): Promise<string> => {
  try {
    return await hash(password, 10);
  } catch (err) {
    console.error(err);
    throw new Error('Can not hash password.');
  }
};

export const verifyPassword = async (
  password: string,
  hashedPassword: string,
): Promise<boolean> => {
  try {
    return await compare(password, hashedPassword);
  } catch (err) {
    console.error(err);
    return false;
  }
};
