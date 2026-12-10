import * as React from 'react';
import { cn } from '@/lib/utils';
export const Table = ({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) => <div className="relative w-full overflow-auto"><table className={cn('w-full text-sm text-left', className)} {...props}/></div>;
export const TableHeader = (props: React.HTMLAttributes<HTMLTableSectionElement>) => <thead {...props} className={cn('border-b bg-muted/60', props.className)}/>;
export const TableBody = (props: React.HTMLAttributes<HTMLTableSectionElement>) => <tbody {...props} className={cn('[&_tr:last-child]:border-0', props.className)}/>;
export const TableRow = (props: React.HTMLAttributes<HTMLTableRowElement>) => <tr {...props} className={cn('border-b transition-colors hover:bg-muted/40', props.className)}/>;
export const TableHead = (props: React.ThHTMLAttributes<HTMLTableCellElement>) => <th scope="col" {...props} className={cn('h-11 px-4 text-xs font-semibold text-muted-foreground whitespace-nowrap', props.className)}/>;
export const TableCell = (props: React.TdHTMLAttributes<HTMLTableCellElement>) => <td {...props} className={cn('p-4 align-middle', props.className)}/>;
