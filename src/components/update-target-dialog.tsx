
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDataContext } from '@/context/data-context';
import { useToast } from '@/hooks/use-toast';

export function UpdateTargetDialog() {
    const { districtTargets, updateOverallTargets } = useDataContext();
    const { toast } = useToast();
    
    // Calculate initial total targets from the per-district data
    const initialTotalMen = React.useMemo(() => Object.values(districtTargets).reduce((sum, t) => sum + t.men, 0), [districtTargets]);
    const initialTotalWomen = React.useMemo(() => Object.values(districtTargets).reduce((sum, t) => sum + t.women, 0), [districtTargets]);

    const [menTarget, setMenTarget] = React.useState(initialTotalMen);
    const [womenTarget, setWomenTarget] = React.useState(initialTotalWomen);

    const handleUpdate = () => {
        updateOverallTargets(Number(menTarget), Number(womenTarget));
         toast({
            title: "Project Targets Updated",
            description: `The new targets have been distributed across all districts.`,
        });
    };

    return (
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Update Overall Project Targets</DialogTitle>
                <DialogDescription>
                    Set the new total Men and Women participant targets for the entire project. The targets will be distributed equally among all 10 districts.
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="men-target">Total Men Target</Label>
                        <Input
                            id="men-target"
                            type="number"
                            value={menTarget}
                            onChange={(e) => setMenTarget(Number(e.target.value))}
                        />
                    </div>
                     <div>
                        <Label htmlFor="women-target">Total Women Target</Label>
                        <Input
                            id="women-target"
                            type="number"
                            value={womenTarget}
                            onChange={(e) => setWomenTarget(Number(e.target.value))}
                        />
                    </div>
                 </div>
                  <div className="text-center pt-2">
                     <p className="text-sm text-muted-foreground">New Total Project Target</p>
                     <p className="text-2xl font-bold">{(menTarget + womenTarget).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">({( (menTarget + womenTarget) / 10).toLocaleString()} per district)</p>
                  </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="ghost">
                        Cancel
                    </Button>
                </DialogClose>
                <DialogClose asChild>
                    <Button type="button" onClick={handleUpdate}>
                        Update Targets
                    </Button>
                </DialogClose>
            </DialogFooter>
        </DialogContent>
    );
}
