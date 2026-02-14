
# Fix: Institute Admin & Teacher Signup Flow

## Problem
When signing up as "Institute Admin" or "Teacher", the user is taken through Steps 2-4 which ask for student-specific fields (education level, grade, board/curriculum). These are irrelevant for institutional roles.

## Solution
Modify `src/pages/Auth.tsx` to show role-appropriate signup steps:

### For Institute Admin (3 steps total)
- **Step 1**: Name, Email, Password, Role selection (existing)
- **Step 2**: Institute details -- Institute Name, Institute Type (school/college/coaching/university), Board Affiliation (CBSE/ICSE/State Board etc.), City, State, Contact Phone
- **Step 3**: Confirmation and account creation

### For Teacher (3 steps total)
- **Step 1**: Name, Email, Password, Role selection (existing)
- **Step 2**: Teaching details -- Primary Subject, Experience Level, City/State (optional). Note: Teachers will be linked to an institute after signup when an Institute Admin invites them.
- **Step 3**: Confirmation and account creation

### For Student/Parent (unchanged, 4 steps)
- Steps 1-4 remain exactly as they are today.

## Technical Changes

### File: `src/pages/Auth.tsx`

1. **Dynamic step count**: Change the total steps from a fixed 4 to a variable based on role:
   - `student` / `parent`: 4 steps
   - `institute_admin` / `teacher`: 3 steps

2. **New state variables** for institute signup:
   - `instituteName`, `instituteType`, `instituteCity`, `instituteState`, `instituteBoardAffiliation`, `institutePhone`

3. **New state variables** for teacher signup:
   - `teacherSubject`, `teacherExperience`

4. **Step 2 rendering**: Add conditional branches based on role:
   - If `institute_admin`: show institute details form
   - If `teacher`: show teaching details form
   - If `student`/`parent`: show existing education level selection (unchanged)

5. **Step 3 rendering**: 
   - If `institute_admin` or `teacher`: show confirmation summary and create account
   - If `student`/`parent`: show existing context-specific fields (grade/board or degree)

6. **Step indicator**: Show correct number of dots (3 for institutional roles, 4 for student/parent)

7. **handleSignup function**: Add branches to build the correct `signupData` object:
   - For `institute_admin`: include `institute_name`, `institute_type`, `board_affiliation`, `city`, `state`, `contact_phone`
   - For `teacher`: include `primary_subject`, `experience_level`
   - Skip education-level-specific fields for these roles

8. **Step validation**: Adjust validation per role so Step 2 for institute_admin requires `instituteName` and `instituteType`, and the final step triggers account creation at Step 3 instead of Step 4.

9. **Confirmation step**: Update the summary text to show role-appropriate info (e.g., "Delhi Public School - CBSE" for institute admin, "Math Teacher" for teacher) instead of "Class 10 - India".

### What does NOT change
- Login flow -- untouched
- Student and Parent signup -- all 4 steps remain identical
- Database schema -- no changes needed (the `handle_new_user` trigger stores `role` and metadata; the `InstituteDashboard` onboarding flow already handles institute creation after first login)
- No new files created -- this is purely a modification to `Auth.tsx`
