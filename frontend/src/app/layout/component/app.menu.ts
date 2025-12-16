// src/app/layout/component/app.menu.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

// 👇 Importamos el AuthService
import { AuthService } from '../../pages/auth/services/auth.service';

// Extendemos MenuItem para aceptar la propiedad "roles"
type RoleMenuItem = MenuItem & {
    roles?: string[];
    items?: RoleMenuItem[];
};

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `
        <ul class="layout-menu">
            <ng-container *ngFor="let item of model; let i = index">
                <li
                    app-menuitem
                    *ngIf="!item.separator"
                    [item]="item"
                    [index]="i"
                    [root]="true"
                ></li>
                <li *ngIf="item.separator" class="menu-separator"></li>
            </ng-container>
        </ul>
    `
})
export class AppMenu implements OnInit {
    // Usamos RoleMenuItem para poder incluir "roles"
    model: RoleMenuItem[] = [];

    constructor(public authService: AuthService) {}

    ngOnInit() {
        // 🔹 Modelo completo con roles por cada opción
        const rawModel: RoleMenuItem[] = [
            {
                label: 'Snouty',
                icon: 'pi pi-fw pi-paw',
                items: [
                    // ==== SOLO ADMIN ====
                    {
                        label: 'Especies',
                        icon: 'pi pi-fw pi-list',
                        routerLink: ['/snouty/especies'],
                        roles: ['ADMIN'],
                    },
                    {
                        label: 'Razas',
                        icon: 'pi pi-fw pi-database',
                        routerLink: ['/snouty/razas'],
                        roles: ['ADMIN'],
                    },
                    {
                        label: 'Usuarios',
                        icon: 'pi pi-fw pi-users',
                        routerLink: ['/snouty/usuarios'],
                        roles: ['ADMIN'],
                    },
                    {
                        label: 'Tutores',
                        icon: 'pi pi-fw pi-briefcase',
                        routerLink: ['/snouty/tutores'],
                        roles: ['ADMIN'],
                    },

                    // Adoptantes: ADMIN y TUTOR (tutor solo lista, el backend limita acciones)
                    {
                        label: 'Adoptantes',
                        icon: 'pi pi-fw pi-user-plus',
                        routerLink: ['/snouty/adoptantes'],
                        roles: ['ADMIN', 'TUTOR'],
                    },

                    // ==== ADMIN + TUTOR (gestión de mascotas propias) ====
                    {
                        label: 'Mascotas',
                        icon: 'pi pi-fw pi-heart',
                        routerLink: ['/snouty/mascotas'],
                        roles: ['ADMIN', 'TUTOR'],
                    },
                    {
                        label: 'Ubicaciones',
                        icon: 'pi pi-fw pi-map-marker',
                        routerLink: ['/snouty/ubicaciones'],
                        roles: ['ADMIN', 'TUTOR'],
                    },
                    {
                        label: 'Cartillas Médicas',
                        icon: 'pi pi-fw pi-book',
                        routerLink: ['/snouty/cartillas-medicas'],
                        roles: ['ADMIN', 'TUTOR'],
                    },
                    {
                        label: 'Vacunas',
                        icon: 'pi pi-fw pi-shield',
                        routerLink: ['/snouty/vacunas'],
                        roles: ['ADMIN', 'TUTOR'],
                    },
                    {
                        label: 'Historial Médico',
                        icon: 'pi pi-fw pi-file',
                        routerLink: ['/snouty/historiales-medicos'],
                        roles: ['ADMIN', 'TUTOR'],
                    },
                    {
                        label: 'Fotos',
                        icon: 'pi pi-fw pi-images',
                        routerLink: ['/snouty/fotos-mascota'],
                        roles: ['ADMIN', 'TUTOR'],
                    },

                    // ==== SOLICITUDES: los 3 roles ====
                    {
                        label: 'Solicitudes',
                        icon: 'pi pi-fw pi-send',
                        routerLink: ['/snouty/solicitudes-adopcion'],
                        roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'],
                    },

                    // Dashboard de mascotas en adopción (principal para Adoptante)
                    {
                        label: 'Mascotas en adopción',
                        icon: 'pi pi-fw pi-heart-fill',
                        routerLink: ['/mascotas-disponibles'],
                        roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'], // si quieres, puedes dejar solo ['ADOPTANTE']
                    },
                                        {
                        label: 'Valoraciones',
                        icon: 'pi pi-fw pi-star',
                        routerLink: ['/snouty/valoraciones'],
                        roles: ['ADMIN', 'TUTOR', 'ADOPTANTE'],
                    },

                ],
            },
        ];

        // 🔹 Aquí filtramos según el rol actual
        this.model = this.filterMenuByRole(rawModel);
    }

    private filterMenuByRole(sections: RoleMenuItem[]): RoleMenuItem[] {
        const user = this.authService.getCurrentUser();

        // Si no hay usuario o rol, no mostramos nada
        if (!user || !user.rol) {
            return [];
        }

        const role = user.rol;

        return sections
            .map(section => {
                const filteredItems = (section.items || []).filter((item: RoleMenuItem) => {
                    // Si el item no define roles → visible para todos
                    if (!item.roles || item.roles.length === 0) {
                        return true;
                    }
                    // Si define roles → solo si el rol actual está permitido
                    return item.roles.includes(role);
                });

                return { ...section, items: filteredItems };
            })
            // Quitamos secciones que se quedan sin items
            .filter(section => section.items && section.items.length > 0);
    }
}
