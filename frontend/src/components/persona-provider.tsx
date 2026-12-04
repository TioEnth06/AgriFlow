"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { personaById, type Persona, type PersonaId } from "@/lib/personas";

const STORAGE_KEY = "agriflow-persona";

type PersonaContextValue = {
  persona: Persona;
  setPersona: (id: PersonaId) => void;
};

const PersonaContext = createContext<PersonaContextValue | null>(null);

function isPersonaId(value: string | null): value is PersonaId {
  return value === "lp" || value === "operator";
}

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const [personaId, setPersonaId] = useState<PersonaId>("lp");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isPersonaId(saved)) setPersonaId(saved);
    else if (saved) window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  function setPersona(id: PersonaId) {
    setPersonaId(id);
    window.localStorage.setItem(STORAGE_KEY, id);
  }

  return <PersonaContext.Provider value={{ persona: personaById(personaId), setPersona }}>{children}</PersonaContext.Provider>;
}

export function usePersona() {
  const value = useContext(PersonaContext);
  if (!value) throw new Error("usePersona must be used inside PersonaProvider");
  return value;
}
