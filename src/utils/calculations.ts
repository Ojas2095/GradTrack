export type Grade = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'P' | 'F' | 'Absent';

export interface Subject {
    id: string;
    name: string;
    credits: number;
    grade: Grade | '';
}

export interface Semester {
    id: string;
    name: string;
    sgpa: number;
    totalCredits: number;
}

// Maps grades to their respective point values (Typical Indian Engineering scale)
export const gradeToPoint = (grade: Grade | ''): number => {
    switch (grade) {
        case 'O': return 10;
        case 'A+': return 9;
        case 'A': return 8;
        case 'B+': return 7;
        case 'B': return 6;
        case 'C': return 5;
        case 'P': return 4;
        case 'F': return 0;
        case 'Absent': return 0;
        default: return 0;
    }
};

// Calculate SGPA for a list of subjects
export const calculateSGPA = (subjects: Subject[]): number => {
    let totalCredits = 0;
    let totalGradePoints = 0;

    subjects.forEach(subject => {
        if (subject.credits > 0 && subject.grade) {
            totalCredits += subject.credits;
            totalGradePoints += subject.credits * gradeToPoint(subject.grade);
        }
    });

    if (totalCredits === 0) return 0;
    return Number((totalGradePoints / totalCredits).toFixed(2));
};

// Calculate CGPA for a list of semesters
export const calculateCGPA = (semesters: Semester[]): number => {
    let totalCredits = 0;
    let totalGradePoints = 0;

    semesters.forEach(sem => {
        if (sem.totalCredits > 0 && sem.sgpa > 0) {
            totalCredits += sem.totalCredits;
            totalGradePoints += sem.sgpa * sem.totalCredits;
        }
    });

    if (totalCredits === 0) return 0;
    return Number((totalGradePoints / totalCredits).toFixed(2));
};

// Calculate target SGPA required to achieve a target CGPA
export const calculateTargetSGPA = (
    currentCGPA: number,
    completedCredits: number,
    targetCGPA: number,
    upcomingCredits: number
): number => {
    if (upcomingCredits === 0) return 0;

    const requiredGradePoints = targetCGPA * (completedCredits + upcomingCredits);
    const existingGradePoints = currentCGPA * completedCredits;
    const neededPoints = requiredGradePoints - existingGradePoints;

    return Number((neededPoints / upcomingCredits).toFixed(2));
}
