"use client";

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

type FilterValue = 'all' | 'uploaded' | 'result';

type FilterProps = {
    value: FilterValue;
    onChange: (value: FilterValue) => void;
}

const Filter = ({ value, onChange }: FilterProps) => {
    return (
        <Select value={value} onValueChange={onChange}>
            <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by" />
            </SelectTrigger>
            <SelectContent>
                <SelectGroup>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="uploaded">Uploaded</SelectItem>
                    <SelectItem value="result">Results</SelectItem>
                </SelectGroup>
            </SelectContent>
        </Select>
    )
}

export default Filter