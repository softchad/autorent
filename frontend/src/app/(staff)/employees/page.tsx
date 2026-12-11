"use client";

import { useDeleteConfirmation } from "@/app/components/staff/useDeleteConfirmation";
import { useState } from "react";
import DataTable, { Column } from "@/app/components/DataTable";
import { ActionButtons } from "@/app/components/ActionButtons";
import EntityModal, { FieldConfig } from "@/app/components/staff/EntityModal";
import type { EmployeeOut } from "@/store/autorentApi";
import { useGetCurrentUserQuery } from "@/store/autorentApi";
import CreateEntityButton from "@/app/components/staff/CreateEntityButton";
import LoadingScreen from "@/app/components/LoadingScreen";
import { useEmployeesData } from "@/hooks/useEmployeesData";
import { formatApiError } from "@/utils/formatApiError";

// Papildo EmployeeOut tik KŪRIMO formai reikalingais laukais (slaptažodis/pakartotas slaptažodis) - atsakyme (EmployeeOut) jų nėra, nes backend niekad nerodo slaptažodžio.
type EmployeeCreate = EmployeeOut & { slaptazodis?: string; repeat_slaptazodis?: string };

// Darbuotojų administravimo lentelė (sąrašas/paieška/rolės filtras/CRUD per modalą) - visa duomenų/API logika laikoma useEmployeesData.ts hook'e.
export default function EmployeesPage() {
  const { confirmDelete, confirmation } = useDeleteConfirmation();
  const [notice, setNotice] = useState<string | null>(null);
  const { data: currentUser } = useGetCurrentUserQuery();
  // Administravimo veiksmai rodomi tik Administratorius vaidmeniui, kurį backend permissions.py atpažįsta kaip turintį Perm.ADMIN teisę.
  const isAdmin = currentUser?.pareigos === "Administratorius";

  const {
    employees,
    filtered,
    isLoading,
    search,
    setSearch,
    roleFilter,
    setRoleFilter,
    selectedEmployee,
    setSelectedEmployee,
    isModalOpen,
    setModalOpen,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
    employeeFields,
  } = useEmployeesData();

  const [editMode, setEditMode] = useState(false);

  // Tik KŪRIMO formoje reikia "pakartokite slaptažodį" lauko (apsauga nuo klaidingai įrašyto slaptažodžio) - employeeFields jo neturi, nes jis nėra realus Employee laukas, siunčiamas į DB.
  const creationFields: FieldConfig<EmployeeCreate>[] = [
    ...employeeFields,
    {
      name: "repeat_slaptazodis",
      label: "Pakartokite slaptažodį",
      type: "password" as const,
      required: true,
    },
  ];
  // Redagavimo forma naudoja employeeFields be slaptažodžio: EntityModal išsaugo kitus profilio laukus nereikalaudamas pakeisti prisijungimo duomenų; slaptažodis privalomas kuriant paskyrą.
  const updateFields = employeeFields.filter((f) => f.name !== "slaptazodis");

  // Lentelės stulpelių aprašas DataTable'ui, IŠVESTAS iš updateFields (tie patys laukai, kuriuos galima redaguoti, rodomi ir sąraše) - "atlyginimas" vienintelis turi SAVO formatavimą (2 skaitmenys po kablelio), kitiems pakanka plokščio DB lauko vardo. Backend'as (žr. employee.py get_employees) KOLEGŲ atlyginimą NEadministratoriui grąžina kaip "null" - "?." + "—" atsarginis variantas ČIA, ne ".toFixed()" tiesiai, kad tai NEsulūžtų, o IR nerodytų klaidinančio "0.00".
  const columns: Column<EmployeeOut>[] = updateFields.map((f) => ({
    label: f.label,
    accessor:
      f.name === "atlyginimas"
        ? (row: EmployeeOut) => row.atlyginimas?.toFixed(2) ?? "—"
        : (f.name as string),
    sortValue: f.name === "atlyginimas" ? (row: EmployeeOut) => row.atlyginimas : undefined,
  }));

  columns.push({
    label: "Veiksmai",
    accessor: (row: EmployeeOut) => (
      <ActionButtons
        onView={() => {
          setSelectedEmployee(row);
          setEditMode(false);
          setModalOpen(true);
        }}
        onEdit={() => {
          setSelectedEmployee(row);
          setEditMode(true);
          setModalOpen(true);
        }}
        onDelete={() => {
          setNotice(null);
          confirmDelete(`Ištrinti darbuotoją „${row.vardas} ${row.pavarde}“?`, async () => {
            try {
              await deleteEmployee({ employeeId: row.darbuotojo_id }).unwrap();
              setSelectedEmployee(null);
              await refetch();
              setNotice("Darbuotojas ištrintas.");
            } catch (err) {
              throw new Error(formatApiError(err, "Negalima ištrinti šio darbuotojo."));
            }
          });
        }}
        // "view"/"edit" PRIVALO būti nurodyti ČIA (ne tik "delete") - ActionButtons "show" NESUJUNGIAMAS su numatytuoju {view:true,edit:true,delete:true}, jis PILNAI PAKEIČIAMAS, tad praleistas raktas reikštų PASLĖPTĄ mygtuką, ne numatytą "true". Trynimas backend'e reikalauja Perm.ADMIN (žr. employee.py delete_employee), ne vien Perm.EDIT kaip redagavimas - be šios patikros Vadybininkas (EDIT, ne ADMIN) matytų trynimo mygtuką, kurį paspaudus serveris VISTIEK atmestų su 403.
        show={{ view: true, edit: true, delete: isAdmin }}
      />
    ),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="space-y-6 text-dim">
      {confirmation}
      {notice && <p role="status" className="mb-3 text-fg">{notice}</p>}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-fg ">Darbuotojai</h1>
        {isAdmin && (
          <CreateEntityButton
            buttonLabel="+ Pridėti darbuotoją"
            modalTitle="Naujas darbuotojas"
            fields={creationFields}
            onCreate={async (data) => {
              setNotice(null);
              // META (ne alert+return) - be šito nesutapimas parodytų perspėjimą, bet EntityModal.commit() (žr. EntityModal.tsx) VIS TIEK laikytų šį "onCreate" SĖKMINGU (jis normaliai grįžtų, nemesdamas klaidos) ir UŽDARYTŲ modalą, sukurdamas darbuotoją su pirmu slaptažodžiu - pakartojimo laukas realiai nebūtų patikrintas.
              if (data.slaptazodis !== data.repeat_slaptazodis) {
                throw new Error("Slaptažodžiai nesutampa.");
              }

              // "data" tipas (CreateEntityButton.tsx) yra Partial<EmployeeCreate> - TypeScript tad kiekvieną lauką laiko GALIMAI nesamu, nors RUNTIME metu EntityModal.commit() jau užtikrino, kad VISI "required: true" laukai (employeeFields useEmployeesData.ts faile) užpildyti; "?? ..." čia TIK tipo patikrai, praktiškai niekad nepasirenka atsarginės reikšmės.
              const prepared = {
                vardas: data.vardas ?? "",
                pavarde: data.pavarde ?? "",
                el_pastas: data.el_pastas ?? "",
                telefono_nr: data.telefono_nr ?? "",
                pareigos: data.pareigos ?? "",
                atlyginimas: data.atlyginimas ?? 0,
                isidarbinimo_data: data.isidarbinimo_data ?? "",
                slaptazodis: data.slaptazodis ?? "",
              };

              try {
                await createEmployee({ employeeCreate: prepared }).unwrap();
                await refetch();
                setNotice("Darbuotojas sukurtas sėkmingai!");
              } catch (e) {
                // META (ne alert) - EntityModal.commit() sugauna šią klaidą, parodo PRIE formos ir PALIEKA modalą atvirą, kad vartotojas neprarastų įvestų duomenų.
                throw new Error(formatApiError(e, "Nepavyko sukurti darbuotojo."));
              }
            }}
          />
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <input
          type="text"
          placeholder="Ieškoti…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border p-2 rounded w-64"
        />
        <select
          className="border p-2 rounded"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="visi">Visos pareigos</option>
          {[...new Set(employees.map((e) => e.pareigos))].sort().map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        rowKey={(e) => e.darbuotojo_id}
        itemsPerPage={10}
      />

      {selectedEmployee && (
        <EntityModal
          key={`${selectedEmployee.darbuotojo_id}-${editMode}`}
          title={`Darbuotojas: ${selectedEmployee.vardas} ${selectedEmployee.pavarde}`}
          entity={selectedEmployee}
          fields={updateFields}
          isOpen={isModalOpen}
          onClose={() => setModalOpen(false)}
          startInEdit={editMode}
          onSave={async (updated) => {
            setNotice(null);
            try {
              await updateEmployee({
                employeeId: selectedEmployee.darbuotojo_id,
                  employeeUpdate: isAdmin ? updated : {
                    vardas: updated.vardas, pavarde: updated.pavarde,
                    telefono_nr: updated.telefono_nr,
                  },
              }).unwrap();
              await refetch();
            } catch (e) {
              // META (ne alert) - EntityModal.commit() (žr. EntityModal.tsx) sugauna šią klaidą, parodo PRIE formos ir PALIEKA modalą atvirą, kad vartotojas neprarastų įvestų duomenų.
              throw new Error(formatApiError(e, "Nepavyko atnaujinti darbuotojo."));
            }
          }}
        />
      )}
    </div>
  );
}
