import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES_BY_REGION } from "@/lib/registration";

export const CountrySelect = ({ id, value, onChange }: { id: string; value: string; onChange: (country: string) => void }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className="h-11"><SelectValue placeholder="Select your country" /></SelectTrigger>
    <SelectContent className="max-h-64">
      {Object.entries(COUNTRIES_BY_REGION).map(([region, countries]) => (
        <SelectGroup key={region}>
          <SelectLabel>{region}</SelectLabel>
          {countries.map((country) => <SelectItem key={country} value={country}>{country}</SelectItem>)}
        </SelectGroup>
      ))}
    </SelectContent>
  </Select>
);
