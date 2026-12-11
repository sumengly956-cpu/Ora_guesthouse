import { useState } from "react";
import RoleManagement from "./RoleManagement";
import PermissionManagement from "./PermissionManagement";
import UserRoles from "./UserRoles";

const sections = [
  { id: "roles", label: "Roles", Page: RoleManagement },
  { id: "permissions", label: "Permissions", Page: PermissionManagement },
  { id: "userRoles", label: "User roles", Page: UserRoles },
];

// users / roles / permissions / user_roles / role_permissions from the database diagram.
export default function AccessControl() {
  const [section, setSection] = useState("roles");
  const { Page } = sections.find((s) => s.id === section);

  return (
    <div>
      <nav aria-label="Access control sections" className="-mx-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1 rounded-xl bg-stone-100 p-1 sm:w-auto sm:flex-wrap">
          {sections.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSection(s.id)}
                aria-current={section === s.id ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold ${
                  section === s.id ? "bg-white text-jungle shadow-sm" : "text-stone-600 hover:text-jungle"
                }`}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 min-w-0">
        <Page />
      </div>
    </div>
  );
}
