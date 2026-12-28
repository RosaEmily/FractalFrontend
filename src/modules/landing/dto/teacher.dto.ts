export interface TeacherDTO {
  id?: string;
  /** Identificador público opaco del docente (el DNI no sale al público). */
  public_id: string;
  first_name: string;
  last_name: string;
  photo_url: string;
  academic_degree_name: string;
  other_academic_degree: string;
  specialty: string;
  experience_years: number;
  description: string;
  cv: string;
  social_networks: {
    other: string | null;
    linkedin: string | null;
    instagram: string | null;
  };
}

export interface TeacherDetailScheduleDTO {
  day: string;
  start_time: string;
  end_time: string;
  /** Instantes UTC de la próxima clase de ese horario. */
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface TeacherDetailCourseDTO {
  program_name: string | null;
  program_prefix: string | null;
  name: string;
  /** Programa al que enlaza el curso; sin él no hay "Ver programa". */
  offer_id?: number | null;
  image_url?: string | null;
  tags: string[];
  start_date: string;
  end_date: string;
  schedules: TeacherDetailScheduleDTO[];
}

export interface TeacherDetailDTO {
  public_id: string;
  first_name: string;
  last_name: string;
  photo_url: string;
  academic_degree_name: string;
  specialty: string;
  experience_years: number;
  description: string;
  cv?: string | null;
  social_networks: {
    other: string | null;
    linkedin: string | null;
    instagram: string | null;
  };
  courses: TeacherDetailCourseDTO[];
  courses_count: number;
  programs_count: number;
}
