// Barrel único: el sistema de diseño se importa siempre desde acá, nunca desde un archivo de components/**.
export { Avatar } from "./components/core/Avatar";
export { Badge } from "./components/core/Badge";
export { BrandLockup } from "./components/core/BrandLockup";
export { Button } from "./components/core/Button";
export { Card } from "./components/core/Card";
export { Icon } from "./components/core/Icon";
export { IconButton } from "./components/core/IconButton";
export { Skeleton } from "./components/core/Skeleton";

export { CalendarMonth } from "./components/data/CalendarMonth";
export { addDays, shiftMonth, weekStart } from "./components/data/calendarMonthDates";
export { EmptyState } from "./components/data/EmptyState";
export { Table } from "./components/data/Table";
export type { TableColumn } from "./components/data/Table";

export { Alert } from "./components/feedback/Alert";
export { Dialog } from "./components/feedback/Dialog";
export { Toast } from "./components/feedback/Toast";

export { Checkbox } from "./components/forms/Checkbox";
export { DatePicker } from "./components/forms/DatePicker";
export { Field } from "./components/forms/Field";
export { Input } from "./components/forms/Input";
export { PasswordField } from "./components/forms/PasswordField";
export { SegmentedControl } from "./components/forms/SegmentedControl";
export { Select } from "./components/forms/Select";
export { Switch } from "./components/forms/Switch";
export { TimePicker } from "./components/forms/TimePicker";
export type { CheckedChangeEvent } from "./components/forms/Checkbox";
export type { ValueChangeEvent } from "./components/forms/pickerValues";
export type { SelectOption } from "./components/forms/Select";

export { SessionUser } from "./components/navigation/SessionUser";
export { SidebarNav } from "./components/navigation/SidebarNav";
export { Topbar } from "./components/navigation/Topbar";

export { KmPosts } from "./components/route/KmPosts";
export { RoadNotice } from "./components/route/RoadNotice";
export { RouteSign } from "./components/route/RouteSign";
