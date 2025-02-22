import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          return (
            value instanceof Date && value.getTime() > new Date().getTime()
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} has to be a future date`;
        },
      },
    });
  };
}
