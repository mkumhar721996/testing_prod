import type { Department, EmployeeSummary, FieldErrors, FieldName } from "@/lib/employees";

interface Props {
  idPrefix: string;
  values: Record<string, string>;
  errors: FieldErrors;
  departments: Department[];
  managers: Pick<EmployeeSummary, "id" | "name">[];
  /** Show the prototype's personal / job fieldsets; the edit form uses one flat grid. */
  grouped?: boolean;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p className="field-error" id={id}>
      {message}
    </p>
  ) : null;
}

export function EmployeeFields({ idPrefix, values, errors, departments, managers, grouped = true }: Props) {
  const a11y = (field: FieldName) => ({
    "aria-invalid": errors[field] ? (true as const) : undefined,
    "aria-describedby": errors[field] ? `${idPrefix}-e-${field}` : undefined,
  });
  const err = (field: FieldName) => <FieldError id={`${idPrefix}-e-${field}`} message={errors[field]} />;

  const personal = (
    <div className="col-grid">
      <div className="field">
        <label htmlFor={`${idPrefix}-name`}>Full name</label>
        <input className="input" id={`${idPrefix}-name`} name="name" autoComplete="off" required defaultValue={values.name} {...a11y("name")} />
        {err("name")}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-email`}>Work email</label>
        <input className="input" id={`${idPrefix}-email`} name="workEmail" type="email" required defaultValue={values.workEmail} {...a11y("workEmail")} />
        {grouped && <p className="field-hint">Used to recognise someone who already has a record.</p>}
        {err("workEmail")}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-phone`}>
          Work phone {grouped && <span className="text-muted">(optional)</span>}
        </label>
        <input className="input" id={`${idPrefix}-phone`} name="workPhone" type="tel" defaultValue={values.workPhone} />
      </div>
    </div>
  );

  const job = (
    <div className="col-grid">
      <div className="field">
        <label htmlFor={`${idPrefix}-title`}>Job title</label>
        <input className="input" id={`${idPrefix}-title`} name="jobTitle" required defaultValue={values.jobTitle} {...a11y("jobTitle")} />
        {err("jobTitle")}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-dept`}>Department</label>
        <select className="input" id={`${idPrefix}-dept`} name="department" required defaultValue={values.department ?? ""} {...a11y("department")}>
          <option value="">Select a department</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
        {err("department")}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-mgr`}>Manager</label>
        <select className="input" id={`${idPrefix}-mgr`} name="managerId" required defaultValue={values.managerId ?? ""} {...a11y("managerId")}>
          <option value="">Select a manager</option>
          {managers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        {err("managerId")}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-start`}>Start date</label>
        <input className="input" id={`${idPrefix}-start`} name="startDate" type="date" required defaultValue={values.startDate} {...a11y("startDate")} />
        {err("startDate")}
      </div>
    </div>
  );

  if (!grouped) {
    return (
      <div className="col-grid">
        {personal.props.children}
        {job.props.children}
      </div>
    );
  }
  return (
    <>
      <fieldset className="form-section stack employee-fieldset">
        <legend className="text-xl font-semibold">Personal details</legend>
        {personal}
      </fieldset>
      <fieldset className="form-section stack employee-fieldset">
        <legend className="text-xl font-semibold">Job details</legend>
        {job}
      </fieldset>
    </>
  );
}
