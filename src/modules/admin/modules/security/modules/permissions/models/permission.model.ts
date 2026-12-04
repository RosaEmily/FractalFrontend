import type { RepositoryBase } from "@/modules/admin/interface/base-repository";
import type {
  PermissionCreateBodyDTO,
  PermissionDTO,
  PermissionUpdateBodyDTO,
} from "../dto/permission.dto";

export interface Permission {
  id: number;
  name: string;
  description: string;
  status: number;
  /** Permiso del catálogo: no se deshabilita ni se elimina. */
  isSystem: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PermissionRepositoryTypes {
  base: RepositoryBase<Permission, PermissionDTO>;
  create: {
    body: PermissionCreateBodyDTO;
  };
  update: {
    body: PermissionUpdateBodyDTO;
  };
}
