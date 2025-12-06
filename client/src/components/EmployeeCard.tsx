import { differenceInYears, format } from 'date-fns';
import { Calendar, Gift, Briefcase, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface Employee {
  Name: string;
  Department: string;
  DOB: Date;
  DateOfJoining: Date;
}

interface EmployeeCardProps {
  employee: Employee;
  index: number;
}

export function EmployeeCard({ employee, index }: EmployeeCardProps) {
  const yearsOfService = differenceInYears(new Date(), new Date(employee.DateOfJoining));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Card className="overflow-hidden border-none shadow-lg hover:shadow-xl transition-all duration-300 group bg-white/80 backdrop-blur-sm">
        <div className="h-2 bg-gradient-to-r from-blue-500 via-primary to-purple-500" />
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/10 to-purple-500/10 flex items-center justify-center text-primary font-bold text-lg border border-primary/20">
                {employee.Name.charAt(0)}
              </div>
              <div>
                <h3 className="font-heading font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                  {employee.Name}
                </h3>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{employee.Department}</span>
                </div>
              </div>
            </div>
            <Badge variant="secondary" className="font-heading font-semibold bg-primary/10 text-primary hover:bg-primary/20">
              {yearsOfService} Years
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm border-t pt-4 mt-2">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Joined
              </span>
              <span className="font-medium">
                {format(new Date(employee.DateOfJoining), 'MMM d, yyyy')}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Gift className="w-3 h-3" /> Birthday
              </span>
              <span className="font-medium">
                {format(new Date(employee.DOB), 'MMM d')}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
