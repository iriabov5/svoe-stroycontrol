import type { components } from "./api/schema";

export function contractorMatches(
  candidate: { name: string; legalName: string; inn: string },
  organization: components["schemas"]["ContractorPreview"]["organization"],
) {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^а-яёa-z0-9]/g, "");
  return (
    candidate.inn === organization.inn &&
    [candidate.name, candidate.legalName].some(
      (name) => normalize(name) === normalize(organization.displayName),
    )
  );
}
