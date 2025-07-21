import {
  registerDecorator,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'XorConstraint', async: false })
export class XorConstraint implements ValidatorConstraintInterface {
  validate(_: any, args: ValidationArguments) {
    const obj = args.object as Record<string, any>;
    const props = args.constraints;

    const definedCount = props.filter(
      (prop: string) => obj[prop] !== undefined && obj[prop] !== null,
    ).length;

    return definedCount === 1;
  }

  defaultMessage(args: ValidationArguments) {
    return `Exactly one of ${args.constraints.join(', ')} must be defined.`;
  }
}

export function Xor(...properties: string[]) {
  return function (target: any) {
    registerDecorator({
      name: 'Xor',
      target: target.constructor,
      propertyName: 'xor_validation', // property giả, không ảnh hưởng đến schema
      constraints: properties,
      validator: XorConstraint,
    });
  };
}
