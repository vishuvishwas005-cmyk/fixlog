import { useEffect, useRef, useState } from 'react';
import SimilarFixes from './SimilarFixes.jsx';
import { SEVERITIES, STATUSES, EMPTY_BUG, validateBug } from '../utils/bugRules.js';

export default function BugForm({ bug, pictures, onSave, onDelete, onClose }) {
  const isNew = !bug._id;
  const dialogRef = useRef(null);
  const [form, setForm] = useState(() =>
    Object.fromEntries(Object.keys(EMPTY_BUG).map((field) => [field, bug[field] ?? '']))
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  // Runs a save or delete, and shows the server's message if it fails.
  async function run(action) {
    setSaving(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage(error.message);
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validateBug(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage('Please fix the marked fields');
      return;
    }
    run(() => onSave(form));
  }

  // Shared settings for every input, so each one shows its own error.
  function field(name) {
    return {
      name,
      value: form[name],
      onChange: handleChange,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    };
  }

  function fieldError(name) {
    return errors[name] && <small id={`${name}-error`}>{errors[name]}</small>;
  }

  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby="form-title" onCancel={onClose}>
      <div className="dialog-picture">
        {pictures[form.severity] && <img src={pictures[form.severity]} alt="" />}
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <h3 id="form-title">{isNew ? 'Add a bug' : bug.title}</h3>

        <label>
          What is broken?
          <input {...field('title')} placeholder="Add to cart shows 404" />
          {fieldError('title')}
        </label>
        <SimilarFixes title={form.title} currentId={bug._id} />
        <label>
          What happens?
          <textarea {...field('description')} rows="2" />
          {fieldError('description')}
        </label>

        <div className="form-row">
          <label>
            Project
            <input {...field('project')} placeholder="Salon website" />
            {fieldError('project')}
          </label>
          <label>
            Owner (who will fix it)
            <input {...field('owner')} placeholder="Ravi" />
            {fieldError('owner')}
          </label>
        </div>

        <div className="form-row">
          <label>
            Severity
            <select {...field('severity')}>
              {SEVERITIES.map((severity) => (
                <option key={severity}>{severity}</option>
              ))}
            </select>
            {fieldError('severity')}
          </label>
          <label>
            Status
            <select {...field('status')}>
              {STATUSES.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            {fieldError('status')}
          </label>
        </div>

        <label>
          Cause: why did it happen?
          <textarea {...field('cause')} rows="2" />
          {fieldError('cause')}
        </label>
        <label>
          Fix: what solved it?
          <textarea {...field('fix')} rows="2" />
          {fieldError('fix')}
        </label>

        <p className="form-message" role="alert">
          {message}
        </p>

        <div className="form-buttons">
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Please wait' : 'Save'}
          </button>
          <button className="button outline" type="button" onClick={onClose}>
            Close
          </button>
          {!isNew && (
            <button
              className="button danger"
              type="button"
              disabled={saving}
              onClick={() => (confirmDelete ? run(onDelete) : setConfirmDelete(true))}
            >
              {confirmDelete ? 'Yes, delete it' : 'Delete'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
