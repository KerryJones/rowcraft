'use client';

import { POWER_ZONES, formatPowerZoneRange } from '@/lib/utils/power-zones';
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';

/** Explains segment colors in the builder: power zones as % FTP. */
export function PowerZoneLegend() {
	return (
		<Accordion className="rounded-lg border border-gray-700/50 bg-gray-800/30 px-3">
			<AccordionItem className="border-gray-800">
				<AccordionTrigger className="text-xs font-medium text-gray-300">
					Power zone reference
				</AccordionTrigger>
				<AccordionContent>
					<ul className="space-y-1 pb-2 text-xs">
						{POWER_ZONES.map((zone) => (
							<li
								key={zone.zone}
								className="grid grid-cols-[12px_2.5rem_1fr_auto] items-center gap-2"
							>
								<span
									className="h-2.5 w-2.5 rounded-full"
									style={{ backgroundColor: zone.color }}
								/>
								<span className="font-semibold text-white">{zone.shortLabel}</span>
								<span className="text-gray-400">{zone.label}</span>
								<span className="font-mono text-gray-500">
									{formatPowerZoneRange(zone)} FTP
								</span>
							</li>
						))}
					</ul>
				</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}
