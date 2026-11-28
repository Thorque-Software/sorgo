import { useNavigate } from "react-router-dom";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuItemIcon, MenuTrigger } from "@ui-sdk/react/menu";
import { Avatar, Icon } from "../design-system";
import { useAuth } from "../auth/AuthContext";
import { useLogout } from "./useLogout";
import "./AccountMenu.css";

// En el teléfono la barra lateral (y su pie con la sesión) no existe, y desde
// 768 px la sesión vive en la barra lateral y este menú se oculta: este
// menú del Topbar es el único lugar para ver con quién se entró y salir. En
// pantallas táctiles chicas se abre como hoja desde abajo, al alcance del pulgar.
export function AccountMenu() {
    const { user } = useAuth();
    const logout = useLogout();
    const navigate = useNavigate();

    if (!user) return null;

    return (
        <div className="flex md:hidden">
        <Menu presentation="auto">
            <MenuTrigger className="account-menu__trigger" aria-label={`Tu cuenta: ${user.username}`}>
                <Avatar name={user.username} />
            </MenuTrigger>
            <MenuContent className="account-menu__content" align="end" sideOffset={4}>
                <MenuGroup>
                    <MenuGroupLabel className="account-menu__label">{user.username}</MenuGroupLabel>
                    <MenuItem className="account-menu__item" onSelect={() => navigate("/instalar")}>
                        <MenuItemIcon>
                            <Icon name="download" size={18} />
                        </MenuItemIcon>
                        Instalar la app
                    </MenuItem>
                    <MenuItem className="account-menu__item" onSelect={logout}>
                        <MenuItemIcon>
                            <Icon name="log-out" size={18} />
                        </MenuItemIcon>
                        Cerrar sesión
                    </MenuItem>
                </MenuGroup>
            </MenuContent>
        </Menu>
        </div>
    );
}
