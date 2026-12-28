import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsString,
  IsUUID,
} from 'class-validator';

export class AssignRoleDto {
  @IsUUID('all', { message: 'Role must be a valid identifier.' })
  roleId!: string;
}

export class SetRolePermissionsDto {
  @IsArray({ message: 'Permissions must be a list.' })
  @ArrayNotEmpty({ message: 'Select at least one permission.' })
  @ArrayUnique({ message: 'Permission keys must be unique.' })
  @IsString({ each: true, message: 'Each permission key must be text.' })
  permissionKeys!: string[];
}
