
"use client";

import * as React from 'react';
import {
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { useDataContext } from '@/context/data-context';

export function UpdateDeadlineDialog() {
    const { targetDate, setTargetDate } = useDataContext();
    const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(
        new Date(targetDate)
    );

    const handleUpdate = () => {
        if (selectedDate) {
            setTargetDate(selectedDate.toISOString());
        }
    };

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Update Target Deadline</DialogTitle>
                <DialogDescription>
                    Select a new benchmark date for the project countdown.
                </DialogDescription>
            </DialogHeader>
            <div className="flex justify-center py-4">
                <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                />
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="ghost">
                        Cancel
                    </Button>
                </DialogClose>
                <DialogClose asChild>
                    <Button type="button" onClick={handleUpdate} disabled={!selectedDate}>
                        Update
                    </Button>
                </DialogClose>
            </DialogFooter>
        </DialogContent>
    );
}
