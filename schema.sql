SET search_path TO health_center;

DROP TABLE IF EXISTS Prescription;
DROP TABLE IF EXISTS Unavailable_slot;
DROP TABLE IF EXISTS Journal;
DROP TABLE IF EXISTS Book;
DROP TABLE IF EXISTS Patient;
DROP TABLE IF EXISTS Doctor;
DROP TABLE IF EXISTS Specialization;
DROP TABLE IF EXISTS Person;
DROP TABLE IF EXISTS Setting;


create table Person (
    person_id int generated always as identity,
    first_name varchar(50) not null,
    last_name varchar(50) not null,
    login_id int not null UNIQUE,
    password varchar(50) not null,
    phone_number varchar(10) not null,
    role varchar(50) not null,

    primary key (person_id),

    check (role in ('admin', 'doctor', 'patient')),
    check (length(password) >= 8),
	check (phone_number ~ '^[0-9]{10}$')
);


create table Specialization (
    spec_id int generated always as identity,
    name varchar(50) not null UNIQUE,
    spec_cost numeric(10, 2) not null,

    primary key(spec_id),
	check(spec_cost >= 0)
);

create table Doctor(
    doctor_id int generated always as identity,
    person int not null UNIQUE,
    spec int not null,
    emp_number varchar(50) not null UNIQUE,
	active boolean not null default true,


    primary key (doctor_id),
    foreign key (person) references Person(person_id),
    foreign key (spec) references Specialization(spec_id)
);

create table Patient (
    patient_id int generated always as identity,
    person int not null UNIQUE,
    patient_number varchar(9) not null UNIQUE,
    gender varchar(1),
    address varchar(50) not null,
    birth_date date not null,
    reg_date date not null,

    primary key (patient_id),
    foreign key (person) references Person(person_id),
	check (gender = 'M' or gender = 'F'),
	check (patient_number ~ '^[0-9]{9}$')
);


create table Book (
    book_id int generated always as identity,
    patient int not null,
    doctor int not null,
    state varchar(50) not null,
    visit_date date not null,
    visit_time time not null,
    book_date timestamp not null,
    book_cost numeric(10, 2) not null,

    primary key (book_id),
    foreign key (patient) references Patient(patient_id),
    foreign key (doctor) references Doctor(doctor_id),

    check (state in ('booked', 'cancelled', 'completed')),
    check (visit_time in ('09:00', '09:30', '10:00', '10:30')),
	check (extract(isodow from visit_date) between 1 and 5),   -- måndag till fredag 
    check (book_cost >= 0)
);

-- En patient kan inte ha två bokningar samma tid
create unique index one_patient_per_slot
    on Book(patient, visit_date, visit_time) where state <> 'cancelled';

-- En läkare kan inte ha två bokningar samma tid
create unique index one_booking_per_slot
    on Book(doctor, visit_date, visit_time) where state <> 'cancelled';

create table Journal (
    journal_id int generated always as identity,
    book int not null UNIQUE,
    diagnosis varchar(50),
    description varchar(300) not null,

    primary key (journal_id),
    foreign key(book) references Book(book_id)

);

create table Prescription (
	prescription_id int generated always as identity,
	journal int not null,
	medicine varchar(50) not null,
	dose varchar(50) not null,
    num_of_days int not null,

	primary key (prescription_id),
    foreign key (journal) references Journal(journal_id),
    check (num_of_days > 0)
	
	
);

create table Setting (
    set_id int not null,
    curr_date date not null,

    primary key(set_id)
);

create table Unavailable_slot (
    doctor int not null,
    slot_date date not null,
    slot_time time not null,

    primary key (doctor, slot_date, slot_time),
    foreign key (doctor) references Doctor(doctor_id),

    check (slot_time in ('09:00', '09:30', '10:00', '10:30')),
	check (extract(isodow from slot_date) between 1 and 5)
);