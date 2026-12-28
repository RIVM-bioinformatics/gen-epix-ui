import type {
  CommonDbApiPermission,
  CommonDbUser,
} from '@gen-epix/api-commondb';
import {
  inject,
  singleton,
} from 'tsyringe';

import type { MyNonIndexRouteObject } from '../../../models/react-router.models';
import { PageEventBusService } from '../PageEventBusService';

@singleton()
export class AuthorizationService {
  public set apiPermissions(permissions: CommonDbApiPermission[]) {
    this.__apiPermissions = permissions;
  }

  public get apiPermissions(): CommonDbApiPermission[] {
    return this.__apiPermissions;
  }

  public set user(user: CommonDbUser | undefined) {
    this.pageEventBusService.emit('changeUser', user);
    this.__user = user;
  }

  public get user(): CommonDbUser | undefined {
    return this.__user;
  }

  private __apiPermissions: CommonDbApiPermission[] = [];

  private __user: CommonDbUser | undefined;

  private readonly pageEventBusService: PageEventBusService;

  public constructor(@inject(PageEventBusService) pageEventBusService: PageEventBusService) {
    this.pageEventBusService = pageEventBusService;
  }


  public doesUserHavePermission<TApiPermission = CommonDbApiPermission>(permissions: NoInfer<TApiPermission>[]): boolean {
    if (!permissions?.length) {
      return true;
    }
    if (!this.apiPermissions?.length) {
      return false;
    }
    return permissions.every(permission => {
      return this.apiPermissions.some(({ command_name, permission_type }) => {
        return command_name === (permission as CommonDbApiPermission).command_name && permission_type === (permission as CommonDbApiPermission).permission_type;
      });
    });
  }

  public doesUserHavePermissionForRoute(route: MyNonIndexRouteObject): boolean {
    const routeHandle = route.handle;
    if (!routeHandle) {
      return true;
    }
    if (routeHandle.requirePermissionForChildRoute) {
      return route.children
        ?.filter((childRoute): childRoute is MyNonIndexRouteObject => !childRoute.index)
        .some(childRoute => this.doesUserHavePermissionForRoute(childRoute)) ?? false;
    }
    const indexRoute = route.children?.find((childRoute) => childRoute.index);
    if (!routeHandle.requiredPermissions?.length && !indexRoute) {
      return true;
    }
    const hasPermissionForRoute = this.doesUserHavePermission(indexRoute?.handle?.requiredPermissions ?? routeHandle.requiredPermissions);
    if (hasPermissionForRoute) {
      return true;
    }
    return false;
  }
}
