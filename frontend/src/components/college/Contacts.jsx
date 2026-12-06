import React from "react";
import { saveCollegeContacts } from "../../services/api.js";
import { Card, Empty, Pill } from "../ui.jsx";

const blankContact = { name:"", designation:"", officialChannel:"", address:"", sourceUrl:"", verificationStatus:"unverified" };
export default function Contacts({ collegeId, initialContacts, onError, onChanged }) {
  const [contacts,setContacts]=React.useState(initialContacts);
  const [form,setForm]=React.useState(blankContact);
  const [editIndex,setEditIndex]=React.useState(-1);
  const [saving,setSaving]=React.useState(false);
  React.useEffect(()=>setContacts(initialContacts),[initialContacts]);
  function change(e){setForm(current=>({...current,[e.target.name]:e.target.value}));}
  function edit(index){setEditIndex(index);setForm({...blankContact,...contacts[index]});}
  function cancel(){setEditIndex(-1);setForm(blankContact);}
  async function save(e){e.preventDefault();const next=[...contacts];if(editIndex<0)next.push(form);else next[editIndex]=form;setSaving(true);onError("");try{const result=await saveCollegeContacts(collegeId,next);setContacts(result.contacts);onChanged(result.contacts);cancel();}catch(err){onError(err.response?.data?.error||"Could not save contact");}finally{setSaving(false);}}
  async function remove(index){const next=contacts.filter((_,i)=>i!==index);setSaving(true);try{const result=await saveCollegeContacts(collegeId,next);setContacts(result.contacts);onChanged(result.contacts);}catch(err){onError(err.response?.data?.error||"Could not remove contact");}finally{setSaving(false);}}
  return (
    <Card title="Contacts" aside={<span className="muted">Email can only be sent to a verified contact</span>}>
      {contacts.length > 0 ? (
        <ul className="rows">{contacts.map((contact, index) => (
          <li key={contact._id || index}>
            <div>
              <strong>{contact.name}</strong>
              <span>{[contact.designation || "Designation not provided", contact.officialChannel || "No email", contact.address].filter(Boolean).join(" · ")}</span>
              {contact.sourceUrl && <a href={contact.sourceUrl} target="_blank" rel="noreferrer">Source</a>}
            </div>
            <div className="actions">
              <Pill tone={contact.verificationStatus === "verified" ? "good" : "warn"}>{contact.verificationStatus || "unknown"}</Pill>
              <button type="button" className="button" onClick={() => edit(index)}>Edit</button>
              <button type="button" className="button" onClick={() => remove(index)} disabled={saving}>Remove</button>
            </div>
          </li>
        ))}</ul>
      ) : <Empty>No college contacts saved yet.</Empty>}
      <h3>{editIndex < 0 ? "Add a contact" : "Edit contact"}</h3>
      <form className="fields" onSubmit={save}>
        <label><span>Full name</span><input name="name" value={form.name || ""} onChange={change} required /></label>
        <label><span>Designation</span><input name="designation" value={form.designation || ""} onChange={change} placeholder="Placement officer" /></label>
        <label><span>Official email</span><input name="officialChannel" type="email" value={form.officialChannel || ""} onChange={change} placeholder="name@college.edu" /></label>
        <label><span>Source URL</span><input name="sourceUrl" type="url" value={form.sourceUrl || ""} onChange={change} placeholder="Official contact page" /></label>
        <label><span>Verification</span><select name="verificationStatus" value={form.verificationStatus} onChange={change}><option value="unverified">Unverified</option><option value="verified">Verified</option><option value="unknown">Unknown</option></select></label>
        <label><span>Postal address / notes</span><input name="address" value={form.address || ""} onChange={change} /></label>
        <div className="actions">
          <button className="button primary" disabled={saving}>{saving ? "Saving…" : editIndex < 0 ? "Add contact" : "Save contact"}</button>
          {editIndex >= 0 && <button type="button" className="button" onClick={cancel}>Cancel</button>}
        </div>
      </form>
    </Card>
  );
}
