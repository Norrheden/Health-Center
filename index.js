process.loadEnvFile('.env');
import pg from "pg";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = readline.createInterface({ input, output });


const client = new pg.Client({
    host: process.env.DB_HOST, 
    port: 55432, 
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 5000,  

});

//Färg för input
const CYAN  = "\x1b[36m";
const RESET = "\x1b[0m";

try {
    await client.connect();
    await client.query("SET search_path TO health_center");
    let program = true;
    while(program) {
        const {loginId, password} = await viewLogin();

        const user = await client.query(`
                                        SELECT * 
                                        FROM Person
                                        LEFT JOIN Doctor ON Doctor.person = Person.person_id
                                        LEFT JOIN Patient ON Patient.person = Person.person_id
                                        WHERE Person.login_id=$1 AND Person.password=$2 AND (Doctor.active IS NULL OR Doctor.active = true)`,
                                        [loginId, password]);
    
        if(user.rowCount === 1) {
            console.log(`Welcome ${user.rows[0].first_name}!`);  
            let currDate = await client.query(`SELECT curr_date FROM Setting WHERE set_id = 1`);
            let d = currDate.rows[0].curr_date;
            console.log(`Today ${d.toLocaleDateString("sv-SE")}`);

             
            let showMeny = true;
            while(showMeny) {
                const choice = await viewMenyRole(user.rows[0].role);
                try {
                    if(user.rows[0].role == "admin") {
                        switch(choice) {
                            case 1: {
                                await addSpecialization();
                                break;
                            }
                            case 2: { 
                                await addDoctor();                  
                                break; 
                            }   
                            case 3: {
                                await deleteDoctor();
                                break;
                            }
                            case 4: {
                                await seeListRegPatients();
                                break;
                            }
                            case 5: {
                                await seeListOfAllUppcomingAppointments();
                                break;
                            }
                            case 6: {
                                await allMedicalRecordsSpePatient();
                                break;
                            } 
                            case 7: {
                                await listPatientsMedicalInformation();
                                break;
                            }
                            case 8: {
                                await setCurrentDate();
                                break;
                            }
                            case 9: {
                                await setVisitCostSpec();
                                break;
                            }    
                            case 10: {
                                await seeStatitics();
                                break;
                            }
                            case 11: {
                                showMeny = false;
                                console.log("")
                                console.log("BACK TO LOGIN")
                                console.log("")
                                break;
                            }
                        }
                    } else if(user.rows[0].role == "doctor") {
                        switch(choice) {
                            case 1: {
                                await defineAvailability(user.rows[0]);
                                break;
                            }
                            case 2: { 
                                await seeListOfAllUppcomingAppointmentsDoc(user.rows[0]);
                                break; 
                            }   
                            case 3: {
                                await seeListOfPatientMedicalRecords(user.rows[0])
                                break;
                            }
                            case 4: {
                                await addMedicalRecord(user.rows[0]);
                                break;
                            }
                            case 5: {
                                await cancelAppointmentDoc(user.rows[0]);
                                break;
                            }
                            case 6: {
                                showMeny = false;
                                console.log("")
                                console.log("BACK TO LOGIN")
                                console.log("")
                                break;
                            } 
                        }
                    } else if(user.rows[0].role == "patient") {
                        switch(choice) {
                            case 1: {
                                await editPersonalInfo(user.rows[0]);
                                break;
                            }
                            case 2: { 
                                await seeListOfDocSpec();
                                break; 
                            }   
                            case 3: {
                                await selectDoctorToBook(user.rows[0]);
                                break;
                            }
                            case 4: {
                                await seeAppointments(user.rows[0]);
                                break;
                            }
                            case 5: {
                                await cancelAppointment(user.rows[0]);
                                break;
                            }
                            case 6: {
                                await seeDiagnosisAndPrescription(user.rows[0]);
                                break;
                            } 
                            case 7: {
                                showMeny = false;
                                console.log("")
                                console.log("BACK TO LOGIN")
                                console.log("")
                                break;
                            }
                        }
                    }
                } catch(err) {
                    console.error("ERROR:", err.message);   
                }
            }
        } else {
            console.log("ERROR: WRONG CREDENTIALS")
        }

    }

} catch(err) {
    console.error("ERROR:", err.message);   

} finally {
    await client.end();
}



async function viewLogin() {
    console.log("");
    console.log("------------------------------");
    console.log("   WELCOME TO HEALTH-CENTER");
    console.log("------------------------------");
    let ok = false;
    while(!ok) {
        console.log("1. LOGIN");
        console.log("2. SIGN UP")
        console.log("3. EXIT")
        const choice = Number(await rl.question("CHOICE: " + CYAN));
        process.stdout.write(RESET); 

        if(choice === 1) {
            const loginId = await rl.question("ID: " + CYAN);
            process.stdout.write(RESET); 
            const password = await rl.question("PASSWORD: " + CYAN);
            process.stdout.write(RESET); 
            ok = true;
            return {loginId, password};
        } else if(choice === 2) {

            const medNum = await rl.question("Your medical number(9 digits): " + CYAN);
            process.stdout.write(RESET); 

            const firstName = await rl.question("First name: " + CYAN);
            process.stdout.write(RESET); 

            const lastName = await rl.question("Last name: " + CYAN);
            process.stdout.write(RESET); 

            const gender = await rl.question("Gender(M/F): " + CYAN);
            process.stdout.write(RESET); 

            const address = await rl.question("Address: " + CYAN);
            process.stdout.write(RESET); 

            const phone = await rl.question("Phone number(10 digits) " + CYAN);
            process.stdout.write(RESET); 

            const birth = await rl.question("Birth date(YYYY-MM-DD): " + CYAN);
            process.stdout.write(RESET); 

            const password = await rl.question("Password(min 8 char): " + CYAN);
            process.stdout.write(RESET); 


            try {
                await client.query("BEGIN");
                const resLoginId = await client.query(`SELECT MAX(login_id) + 1 AS next_id FROM Person WHERE role = 'patient'`);

                let person = await client.query(`INSERT INTO PERSON(first_name, last_name, password, phone_number, role, login_id) values ($1, $2, $3, $4, $5, $6)
                                RETURNING person_id`,
                                [firstName, lastName, password,phone, "patient", resLoginId.rows[0].next_id]);

                let currDate = await client.query(`SELECT curr_date FROM Setting WHERE set_id = 1`);

                await client.query(`INSERT INTO PATIENT(person, patient_number, gender, address, birth_date, reg_date) values ($1, $2, $3, $4, $5, $6)`, 
                                [person.rows[0].person_id, medNum, gender, address, birth, currDate.rows[0].curr_date]
                )
                await client.query("COMMIT");
                console.log("Succesfully created a new patient!");
                console.log(`Your login id will be: ${resLoginId.rows[0].next_id}`)
                console.log("");


            } catch(err) {
                await client.query("ROLLBACK");
                console.log("ERROR: ", err.message);
                
            }
        } else if(choice === 3) {
            await client.end();
            process.exit(0);
        }

    }
   
    
    console.log("");



}

async function viewMenyRole(role) {
    let ok = false
    let choice;

    console.log("");
    console.log("-----MENU-----");
    if(role === "admin") {
        console.log("1: ADD SPECIALIZATION"); 
        console.log("2: ADD DOCTOR:"); 
        console.log("3: DELETE DOCTOR:"); 
        console.log("4: SEE LIST OF ALL REGISTERED PATIENTS:"); 
        console.log("5: SEE LIST OF ALL UPCOMING APPOINTMENTS:"); 
        console.log("6: SEE ALL MEDIACAL RECORDS OF SPECIFIC PATIENT:");
        console.log("7: LIST OF PATIENTS MEDICAL INFORMATION:");
        console.log("8: SET CURRENT DATE:");
        console.log("9: SET VISIT COST OF SPECIALIZATION:");
        console.log("10: STATISTICS:");
        console.log("11: LOG OUT:");
        


        while(!ok) {
            choice = Number(await rl.question("CHOICE: " + CYAN));
            process.stdout.write(RESET); 
            switch(choice) {
                case 1: 
                case 2:
                case 3: 
                case 4:
                case 5: 
                case 6:
                case 7: 
                case 8:
                case 9: 
                case 10:
                case 11: 
                    ok = true;
                    break;
                default:
                    console.error("ERROR: Choice dont exist")
            }
        }

    } else if(role == "doctor") {
        console.log("1: DEFINE YOUR AVAILABILITY NEXT WEEK");
        console.log("2: SEE LIST OF UPPCOMING APPOINTMENTS");
        console.log("3. SEE PATIENT MEDICAL RECORDS"); 
        console.log("4. ADD MEDICAL RECORD FOR APPOINTMENT(--COMPLETE THE APPOINTMENT--)"); 
        console.log("5: CANCEL APPOINTMENT"); 
        console.log("6: LOG OUT:");


        while(!ok) {
            choice = Number(await rl.question("CHOICE: " + CYAN));
            process.stdout.write(RESET); 
            switch(choice) {
                case 1: 
                case 2:
                case 3: 
                case 4:
                case 5: 
                case 6:
                    ok = true;
                    console.log("Correct choice")
                    break;
                default:
                    console.error("ERROR: Choice dont exist")
            }
        }
    } else if(role == "patient") {

        console.log("1: EDIT PERSONAL INFORMATION");
        console.log("2: SEE LIST OF DOCTORS(--SEARCH SPEC--)");
        console.log("3: SELECT DOCTOR TO BOOK");//*
        console.log("4: SEE APPOINTMENTS"); 
        console.log("5: CANCEL APPOINTMENT"); 
        console.log("6: SEE DIAGNOSIS AND PRESCRIPTION"); 
        console.log("7: LOG OUT:"); 


        while(!ok) {
            choice = Number(await rl.question("CHOICE: " + CYAN));
            process.stdout.write(RESET);
            switch(choice) {
                case 1: 
                case 2:
                case 3: 
                case 4:
                case 5: 
                case 6:
                case 7:
                    ok = true;
                    console.log("Correct choice")
                    break;
                default:
                    console.error("ERROR: Choice dont exist")
            }
        }
    }
    console.log("");
    return choice;

}

//ADMIN
async function addSpecialization() {
    let nameSpec = await rl.question("Name of the specialization: " + CYAN);
    process.stdout.write(RESET); 

    let costSpec = Number(await rl.question("Cost: " + CYAN));
    process.stdout.write(RESET); 

    const res = await client.query(`INSERT INTO Specialization(name, spec_cost) values($1, $2)`,
                                    [nameSpec,costSpec]);
    if(res.rowCount === 1) {
        console.log("");
        console.log("Specialization added!");
    }
}
async function addDoctor() {
    let firstName = await rl.question("First name of doctor: " + CYAN);
    process.stdout.write(RESET); 

    let lastName = await rl.question("Last name: " + CYAN);
    process.stdout.write(RESET); 


    const resLoginId = await client.query(`SELECT MAX(login_id) + 1 AS next_id FROM Person WHERE role = 'doctor'`);
    console.log(`Doctors login id will be ${Number(resLoginId.rows[0].next_id)}`);

    let pass = await rl.question("Password(minimum 8 char): " + CYAN);
    process.stdout.write(RESET); 

    let phoneNumber = await rl.question("Phone number (10 dig): " + CYAN);
    process.stdout.write(RESET); 


    console.log("SELECT A SPECIALIZATION ID: ")
    const resSpec = await client.query(`SELECT spec_id, name FROM Specialization`);
    console.table(resSpec.rows);

    let specId = Number(await rl.question("Spec ID: " + CYAN));
    process.stdout.write(RESET); 


    let empNum = await rl.question("Employer number (must look like EMPxxx): " + CYAN);
    process.stdout.write(RESET); 


    try{
        await client.query("BEGIN");
        const resDoctorPerson = await client.query(`INSERT INTO PERSON (first_name, last_name, login_id, password, phone_number, role) values($1, $2, $3, $4, $5, $6)
                                                RETURNING person_id`,
                                                [firstName, lastName, Number(resLoginId.rows[0].next_id), pass, phoneNumber, 'doctor'])
        await client.query(`INSERT INTO DOCTOR (person, spec, emp_number) values($1, $2, $3)`,
                                        [resDoctorPerson.rows[0].person_id, specId, empNum]);
        
        await client.query("COMMIT");
        console.log("New doctor added!");
    } catch(err) {
        await client.query("ROLLBACK");
        console.log("ERROR", err.message);
    }
}

async function deleteDoctor() {
    console.log("DOCTORS TO CHOOSE:");
    const resListOfDoc = await client.query(`SELECT Doctor.doctor_id, Person.first_name, Person.last_name, Specialization.name
                                            FROM Doctor
                                            INNER JOIN Person ON Doctor.person = Person.person_id
                                            INNER JOIN Specialization ON Doctor.spec = Specialization.spec_id
                                            WHERE Doctor.active = true`);
    console.log(resListOfDoc.rows);

    let docId = Number(await rl.question("Enter doctor id to delete: " + CYAN));
    process.stdout.write(RESET); 

    
    const seeListOfUppcomingAppointment = await client.query(`SELECT PatientPerson.first_name AS patient_first_name,
                                                                PatientPerson.last_name AS patient_last_name,
                                                                DoctorPerson.first_name AS doctor_first_name,
                                                                DoctorPerson.last_name AS doctor_last_name,
                                                                Book.visit_date, Book.visit_time, Book.state
                                                                FROM Book
                                                                INNER JOIN Patient ON Patient.patient_id = Book.patient
                                                                INNER JOIN Person AS PatientPerson ON PatientPerson.person_id = Patient.Person
                                                                INNER JOIN Doctor ON Doctor.doctor_id = Book.doctor
                                                                INNER JOIN Person AS DoctorPerson ON DoctorPerson.person_id = Doctor.person
                                                                WHERE Book.state = 'booked' AND Book.doctor = $1`,
                                                                [docId]);
    console.log(seeListOfUppcomingAppointment.rows);
    if(seeListOfUppcomingAppointment.rowCount === 0) {
        const upd = await client.query(`UPDATE Doctor SET active = false WHERE doctor_id = $1`,[docId]);
        if(upd.rowCount === 0) {
            console.log("ERROR: No doctor with that id");
        } else {
            console.log("Succesfully deactivated doctor");
        }
    } else {
        console.log("ERROR: Cannot delete doctor who have appointments left");
    }


}

async function seeListRegPatients() {
    const res = await client.query(`
                                    SELECT Patient.patient_id, Patient.patient_number, Person.first_name, Person.last_name,
                                    Patient.gender, Patient.address, Person.phone_number, to_char(Patient.birth_date, 'YYYY-MM-DD') as birth_date,  to_char(Patient.reg_date, 'YYYY-MM-DD') as reg_date
                                    FROM Patient
                                    INNER JOIN Person ON Patient.person = Person.person_id`);

    console.log(res.rows)
}

async function seeListOfAllUppcomingAppointments() {

    const res = await client.query(`
                                    SELECT to_char(Book.visit_date, 'YYYY-MM-DD') as visit_date, to_char(Book.visit_time, 'HH24:MI') as visit_time,
                                    PatientPerson.first_name AS patient_first_name,
                                    PatientPerson.last_name AS patient_last_name,
                                    Patient.patient_number,
                                    DoctorPerson.first_name AS doctor_first_name,
                                    DoctorPerson.last_name AS doctor_last_name,
                                    Specialization.name AS specialization
                                    FROM Book
                                    INNER JOIN Patient ON Patient.patient_id = Book.patient
                                    INNER JOIN Person AS PatientPerson ON PatientPerson.person_id = Patient.person
                                    INNER JOIN Doctor ON Doctor.doctor_id = Book.doctor
                                    INNER JOIN Person AS DoctorPerson ON DoctorPerson.person_id = Doctor.person
                                    INNER JOIN Specialization ON Specialization.spec_id = Doctor.spec
                                    WHERE Book.state = 'booked' AND Book.visit_date >= (SELECT curr_date FROM Setting WHERE set_id = 1)
                                    ORDER BY Book.visit_date, Book.visit_time`);
    console.log(res.rows);
}
async function setCurrentDate() {
    let curr = await client.query("SELECT curr_date FROM Setting WHERE set_id = 1");
    console.log(`Current application date ${curr.rows[0].curr_date.toDateString()}`);

    console.log("1. Set new date");
    console.log("2. Reset to today");
    let choice = Number(await rl.question("Choice: " + CYAN));
    process.stdout.write(RESET); 


    if(choice === 1) {
        let newDate = await rl.question("New date (YYYY-MM-DD): " + CYAN);
        process.stdout.write(RESET); 

        await client.query("UPDATE Setting SET curr_date = $1 WHERE set_id = 1", [newDate]);
        console.log("Succesfully updated current date")
    } else if(choice === 2) {
        await client.query("UPDATE Setting SET curr_date = CURRENT_DATE WHERE set_id = 1");
        console.log("Succesfully updated current date")
    } else {
        console.log("Choice dont exist")
    }
}

async function allMedicalRecordsSpePatient() {

    const listOfP = await client.query(`SELECT Patient.patient_id, Person.first_name, Person.last_name,
                                    Patient.gender, Patient.address, Person.phone_number, to_char(Patient.birth_date, 'YYYY-MM-DD') as birth_date,  to_char(Patient.reg_date, 'YYYY-MM-DD') as reg_date
                                    FROM Patient
                                    INNER JOIN Person ON Patient.person = Person.person_id`);

    console.table(listOfP.rows);

    let choice = Number(await rl.question("Select patient id to see medical records: " + CYAN));
    process.stdout.write(RESET); 


    const medical = await client.query(`SELECT to_char(Book.visit_date, 'YYYY-MM-DD') AS visit_date, to_char(Book.visit_time, 'HH24:MI') AS visit_time, 
                                        DocPerson.first_name || ' ' || DocPerson.last_name AS doctor,
                                        Journal.diagnosis, Journal.description, Prescription.medicine, Prescription.dose, Prescription.num_of_days
                                        FROM Book
                                        INNER JOIN Journal ON Journal.book = Book.book_id
                                        INNER JOIN Doctor ON Doctor.doctor_id = book.doctor
                                        INNER JOIN Person as docPerson ON docPerson.person_id = Doctor.person
                                        LEFT JOIN Prescription ON Prescription.journal = Journal.journal_id
                                        WHERE book.patient = $1`,
                                        [choice])
    if(medical.rowCount === 0) {
        console.log("No medical record for this patient");
        return;
    } else {
        console.log("Medical record")
        console.log(medical.rows);
    }
}
async function listPatientsMedicalInformation() {
    const list = await client.query(`SELECT Patient.patient_number, Person.first_name || ' ' || Person.last_name as name,
                                    SUM(Book.book_cost) as total_cost
                                FROM Patient
                                INNER JOIN Person on Person.person_id = patient.person
                                LEFT JOIN Book ON Book.patient = Patient.patient_id AND Book.state = 'completed'
                                GROUP BY Patient.patient_number, Person.first_name, Person.last_name`); //AND Book.state = 'completed' i ON är för att kopplas varje patient bara till sina genomförda besök

    console.log("List of patients medical information")
    console.table(list.rows);
}
async function setVisitCostSpec() {
    console.log("Specializations")
    const resSpec = await client.query(`SELECT spec_id, name, spec_cost FROM Specialization`);
    console.table(resSpec.rows);

    let choice = Number(await rl.question("Select spec id to select specialization: " + CYAN));
    process.stdout.write(RESET); 

    let cost = await rl.question("New visit cost: " + CYAN);
    process.stdout.write(RESET); 



    const res = await client.query(`UPDATE Specialization SET spec_cost = $1 WHERE spec_id = $2`,
        [cost,choice]
    )
    if(res.rowCount === 0) {
        console.log("ERROR: Spec dont exist");
    } else {
        console.log(`Successfully updated the visit cost`);
    }

    
}

async function seeStatitics() { 
    const income = await client.query(`SELECT Specialization.name,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 1 THEN Book.book_cost ELSE 0 END) AS Jan,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 2 THEN Book.book_cost ELSE 0 END) AS Feb,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 3 THEN Book.book_cost ELSE 0 END) AS Mar,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 4 THEN Book.book_cost ELSE 0 END) AS Apr,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 5 THEN Book.book_cost ELSE 0 END) AS Maj,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 6 THEN Book.book_cost ELSE 0 END) AS Jun,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 7 THEN Book.book_cost ELSE 0 END) AS Jul,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 8 THEN Book.book_cost ELSE 0 END) AS Aug,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 9 THEN Book.book_cost ELSE 0 END) AS Sep,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 10 THEN Book.book_cost ELSE 0 END) AS Okt,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 11 THEN Book.book_cost ELSE 0 END) AS Nov,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 12 THEN Book.book_cost ELSE 0 END) AS Dec,
                                        COUNT(Book.book_id) as total_visits
                                        FROM Specialization
                                        LEFT JOIN Doctor ON Doctor.spec = Specialization.spec_id
                                        LEFT JOIN Book ON Book.doctor = Doctor.doctor_id AND Book.state = 'completed'
                                        GROUP BY Specialization.name`);
                        
    const visits = await client.query(`SELECT Specialization.name,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 1 THEN 1 ELSE 0 END) AS Jan,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 2 THEN 1 ELSE 0 END) AS Feb,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 3 THEN 1 ELSE 0 END) AS Mar,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 4 THEN 1 ELSE 0 END) AS Apr,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 5 THEN 1 ELSE 0 END) AS Maj,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 6 THEN 1 ELSE 0 END) AS Jun,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 7 THEN 1 ELSE 0 END) AS Jul,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 8 THEN 1 ELSE 0 END) AS Aug,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 9 THEN 1 ELSE 0 END) AS Sep,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 10 THEN 1 ELSE 0 END) AS Okt,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 11 THEN 1 ELSE 0 END) AS Nov,
                                        SUM(CASE WHEN EXTRACT(MONTH FROM Book.visit_date) = 12 THEN 1 ELSE 0 END) AS Dec,
                                        COUNT(Book.book_id) as total_visits
                                        FROM Specialization
                                        LEFT JOIN Doctor ON Doctor.spec = Specialization.spec_id
                                        LEFT JOIN Book ON Book.doctor = Doctor.doctor_id AND Book.state = 'completed'
                                        GROUP BY Specialization.name`);
    console.log("STATITICS");
    console.log("Income per month");
    console.table(income.rows);
    console.log("");

    console.log("Visits per month");
    console.table(visits.rows);


}

//DOCTOR

async function defineAvailability(user) {
    console.log("1. Mark slot as NOT available")
    console.log("2. Mark slot as available")

    const mode = Number(await rl.question("Choice: " + CYAN));
    process.stdout.write(RESET); 

    if(mode === 1) {

        const freeSlots = await client.query(`
            SELECT to_char(slot_date, 'YYYY-MM-DD') as slot_date, 
            to_char(slot_time, 'HH24:MI') as slot_time
            
            FROM (
                SELECT curr_date + (8 - CAST(EXTRACT(ISODOW FROM curr_date) as int)) + n as slot_date, slot_time
                FROM Setting, 
                    generate_series(0, 4) AS n,
                    (VALUES(time '09:00'), (time '09:30'), (time '10:00'), (time '10:30')) AS t(slot_time)
                WHERE set_id = 1

                EXCEPT 
                -- Minus tider läkaren inte är tillgänglig
                SELECT slot_date, slot_time
                FROM Unavailable_slot
                WHERE doctor = $1

                EXCEPT
                -- Minus tider som redan är bokade
                SELECT visit_date, visit_time
                FROM Book
                WHERE doctor = $1 AND state <> 'cancelled'

            ) AS free ORDER BY 1, 2`,
            [user.doctor_id]);

        console.log("Free slots next week");
        console.table(freeSlots.rows);

        let index = Number(await rl.question("Select the index that you want to be unavailable: " + CYAN));
        process.stdout.write(RESET); 

        console.log(`${freeSlots.rows[index].slot_date} ${freeSlots.rows[index].slot_time}`)
        let ok = await rl.question("You sure you want to procced? (y/n):" + CYAN);
        process.stdout.write(RESET); 


        
        if(ok.toLocaleLowerCase() === "y") {
            try{
                await client.query("BEGIN");
                await client.query(`INSERT INTO Unavailable_slot(doctor, slot_date, slot_time) values($1, $2, $3)`, 
                                    [user.doctor_id, freeSlots.rows[index].slot_date, freeSlots.rows[index].slot_time]);
                await client.query("COMMIT");
                console.log("The date i now not available");
            } catch(err) {
                await client.query(`ROLLBACK`);
                console.log(`ERROR: ` + err.message);
            }
        } else {
            return;
        }

    } else if(mode === 2) {
        const list = await client.query(`SELECT to_char(slot_date, 'YYYY-MM-DD') as slot_date, to_char(slot_time, 'HH24:MI') as slot_time FROM Unavailable_slot
                                        WHERE doctor = $1 AND slot_date > (SELECT curr_date FROM Setting WHERE set_id = 1)`, 
                                        [user.doctor_id]);
        if(list.rowCount === 0) {
            console.log("No unavailable spot");
            return;
        } else {
            console.log("Your unavailable slots: ")
            console.table(list.rows);

            let index = Number(await rl.question("Select the index that you want to be available: " + CYAN));
            process.stdout.write(RESET); 

            console.log(`${list.rows[index].slot_date} ${list.rows[index].slot_time}`)
            let ok = await rl.question("You sure you want to procced? (y/n):" + CYAN);
            process.stdout.write(RESET); 
    
            if(ok.toLocaleLowerCase() === "y") {
                try{
                    await client.query("BEGIN");
                    await client.query(`DELETE FROM Unavailable_slot WHERE doctor = $1 AND slot_date = $2 AND slot_time = $3`, 
                                        [user.doctor_id, list.rows[index].slot_date, list.rows[index].slot_time]);
                    await client.query("COMMIT");
                    console.log("The date i now available for booking");
                } catch(err) {
                    await client.query(`ROLLBACK`);
                    console.log(`ERROR: ` + err.message);
                }
            } else {
                return;
            }


        }
    } else {
        console.log("ERROR: Choice dont exist");
    }
    
}
async function seeListOfAllUppcomingAppointmentsDoc(user) {
    const list = await client.query(`SELECT Person.first_name, Person.last_name, Book.state, to_char(Book.visit_date, 'YYYY-MM-DD') AS visit_date, to_char(Book.visit_time, 'HH24:MI') AS visit_time, Book.book_date, Book.book_cost
                                    FROM Book
                                    INNER JOIN Patient ON Patient.patient_id = Book.patient
                                    INNER JOIN Person ON Person.person_id = Patient.person
                                    WHERE Book.doctor = $1 AND Book.state = 'booked'
                                        AND Book.visit_date >= (SELECT curr_date FROM Setting WHERE set_id = 1)

                                    ORDER BY Book.visit_date, Book.visit_time`,
                                    [user.doctor_id])
    if(list.rowCount != 0) {
        console.log("Uppcoming appointments: ")
        console.table(list.rows)

    } else {
        console.log("No uppcoming appointments")
    }

    const missing = await client.query(`SELECT Person.first_name, Person.last_name, Book.state, to_char(Book.visit_date, 'YYYY-MM-DD') AS visit_date, to_char(Book.visit_time, 'HH24:MI') AS visit_time, book_date, book_cost
                                        FROM Book
                                        INNER JOIN Patient ON Patient.patient_id = Book.patient
                                        INNER JOIN Person ON Person.person_id = Patient.person
                                        WHERE Book.doctor = $1 AND Book.state = 'booked'
                                            AND Book.visit_date < (SELECT curr_date FROM Setting WHERE set_id = 1)
                                        ORDER BY Book.visit_date, Book.visit_time`,
                                        [user.doctor_id])
    if(missing.rowCount != 0) {
        console.log("Dont forget to write journal to: ")
        console.table(missing.rows);
    }

        
}

async function seeListOfPatientMedicalRecords(user) {
    const listPatients = await client.query(`SELECT DISTINCT Patient.patient_id, Person.first_name, Person.last_name, Patient.patient_number
                                            FROM Patient
                                            INNER JOIN Person ON Person.person_id = Patient.person
                                            INNER JOIN Book ON Book.patient = Patient.patient_id
                                            WHERE Book.doctor = $1 AND Book.state <> 'cancelled'`,
                                            [user.doctor_id]);
    console.table(listPatients.rows);

    console.log("Select patient ID to view medical records")
    let choice = Number(await rl.question("CHOICE: " + CYAN));
    process.stdout.write(RESET); 

    let found = false;
    for(let patient of listPatients.rows) {
        if(patient.patient_id === choice) {
            found = true;

            const medical = await client.query(`SELECT to_char(Book.visit_date, 'YYYY-MM-DD') AS visit_date, to_char(Book.visit_time, 'HH24:MI') AS visit_time, 
                                                DocPerson.first_name || ' ' || DocPerson.last_name AS doctor,
                                                Journal.diagnosis, Journal.description, Prescription.medicine, Prescription.dose, Prescription.num_of_days
                                                FROM Book
                                                INNER JOIN Journal ON Journal.book = Book.book_id
                                                INNER JOIN Doctor ON Doctor.doctor_id = book.doctor
                                                INNER JOIN Person as docPerson ON docPerson.person_id = Doctor.person
                                                LEFT JOIN Prescription ON Prescription.journal = Journal.journal_id
                                                WHERE book.patient = $1`,
                                                [choice])

            
            if(medical.rowCount === 0) {
                console.log("No medical record found");
                return;
            }
            for(let i =0; i<medical.rows.length; i++) {
                let visitDate = medical.rows[i].visit_date ? medical.rows[i].visit_date : "-----";
                let visitTime = medical.rows[i].visit_time ? medical.rows[i].visit_time : "-----";
                let doctor = medical.rows[i].doctor ? medical.rows[i].doctor : "-----";
                let diagnosis = medical.rows[i].diagnosis ? medical.rows[i].diagnosis : "-----";
                let description = medical.rows[i].description ? medical.rows[i].description : "-----";
                let medicine = medical.rows[i].medicine ? medical.rows[i].medicine : "-----";
                let dose = medical.rows[i].dose ? medical.rows[i].dose : "-----";
                let numOfDays = medical.rows[i].num_of_days ? medical.rows[i].num_of_days : "-----";
                console.log("<--------------------->")

                console.log("Visit date");
                console.log(visitDate + " " + visitTime);
                console.log("")

                console.log("Doctor");
                console.log(doctor)
                console.log("")

                console.log("Diagnosis")
                console.log(diagnosis);
                console.log("")

                console.log("Description");
                console.log(description);
                console.log("")

                console.log("Medicine");
                console.log(medicine);
                console.log("")

                console.log("Dose")
                console.log(dose);
                console.log("")

                console.log("Number of days")
                console.log(numOfDays);

                console.log("<--------------------->")

            }
            break;
            
        }
    }
    if(!found) {
        console.log("ERROR: No patient found")
    }



}
async function addMedicalRecord(user) {

    const missing = await client.query(`SELECT Book.book_id, Person.first_name, Person.last_name, state, to_char(Book.visit_date, 'YYYY-MM-DD') AS visit_date, to_char(Book.visit_time, 'HH24:MI') AS visit_time, book_date, book_cost
                                        FROM Book
                                        INNER JOIN Patient ON Patient.patient_id = Book.patient
                                        INNER JOIN Person ON Person.person_id = Patient.person
                                        WHERE Book.doctor = $1 AND Book.state = 'booked'
                                            AND Book.visit_date < (SELECT curr_date FROM Setting WHERE set_id = 1)
                                        ORDER BY Book.visit_date, Book.visit_time`,
                                        [user.doctor_id])

    if(missing.rowCount === 0) {
        console.log("No appointments waiting for medical record");
        return;
    }
    console.log("Missing medical record");
    console.table(missing.rows);


    for(let book of missing.rows) {
        console.log(`Adding medical record for ${book.book_id}`)
        let diagnosis = await rl.question("Diagnosis: " + CYAN);
        process.stdout.write(RESET); 

        let description = await rl.question("Description: " + CYAN);
        process.stdout.write(RESET); 

        let answer = await rl.question("Do you want to add prescription(y/n): " + CYAN); 
        process.stdout.write(RESET); 


        let medicine = null;
        let dose = null;
        let num_of_days = null;

        if(answer.toLocaleLowerCase() === "y") {
            medicine = await rl.question("Medicine: " + CYAN);
            process.stdout.write(RESET); 

            dose = await rl.question("Dose: " + CYAN);
            process.stdout.write(RESET); 

            num_of_days = Number(await rl.question("Number of days of dose: " + CYAN));
            process.stdout.write(RESET); 

        }

        try {
            await client.query("BEGIN");
            const journal = await client.query(`INSERT INTO Journal(book, diagnosis, description) values($1, $2, $3)
                                                RETURNING journal_id`,
                                                [book.book_id, diagnosis, description]);
            
            if(medicine !== null) {
                await client.query(`INSERT INTO Prescription(journal, medicine, dose, num_of_days) values ($1, $2, $3, $4)`,
                                    [journal.rows[0].journal_id, medicine, dose, num_of_days]);
            }
            await client.query("UPDATE Book SET state = 'completed' WHERE book_id = $1", [book.book_id]);
            await client.query("COMMIT");
            console.log("Medical record saved. Appointment completed.");

        } catch(err) {
            await client.query("ROLLBACK");
            console.log("ERROR:", err.message);
        }

        

    }

}
async function cancelAppointmentDoc(user) {
    const list = await client.query(`SELECT Book.book_id, Person.first_name, Person.last_name, to_char(Book.visit_date,'YYYY-MM-DD') as visit_date, to_char(Book.visit_time, 'HH24:MI') as visit_time, to_char(Book.book_date, 'YYYY-MM-DD HH24:MI') as book_date
                                    FROM Book
                                    INNER JOIN Patient ON Patient.patient_id = Book.patient
                                    INNER JOIN Person ON Person.person_id = Patient.person
                                    WHERE Book.doctor = $1 AND Book.state = 'booked'
                                        AND Book.visit_date >= (SELECT curr_date FROM Setting WHERE set_id = 1)`,
                                    [user.doctor_id]);

    if(list.rowCount === 0) {
        console.log("No appointments to cancel.")
        return;
    }
    console.log("APPOINTMENTS:")
    console.table(list.rows);

    const bookId = Number(await rl.question(`Select book id to cancel: ` + CYAN));
    process.stdout.write(RESET); 

    const ok = await rl.question(`You want to procced? (y/n): ` + CYAN);
    process.stdout.write(RESET); 

    if(ok.toLocaleLowerCase() === "y") {
        try {
            await client.query("BEGIN")
            const res = await client.query(`UPDATE Book SET state = 'cancelled'
                                WHERE book_id = $1 AND doctor = $2 AND state = 'booked'`,
                                [bookId, user.doctor_id]);

            if(res.rowCount === 0) {
                await client.query("ROLLBACK");
                console.log("ERROR: No uppcoming booking")
            } else {
                await client.query("COMMIT");
                console.log("Appointment cancelled");
            }
            
        } catch(err) {
            await client.query("ROLLBACK")
            console.log("ERROR:", err.message);
        }
    }
}

//PATIENT
async function editPersonalInfo(user) {
    let currInfo = await client.query(`SELECT Person.first_name, Person.last_name, Person.phone_number, Patient.gender, Patient.address, Patient.patient_number, Patient.reg_date 
                                FROM Person
                                INNER JOIN Patient ON Patient.person = Person.person_id
                                WHERE Person_id = $1`,
                                [user.person_id]);

    let info = [currInfo.rows[0].first_name, currInfo.rows[0].last_name, currInfo.rows[0].phone_number, currInfo.rows[0].gender,currInfo.rows[0].address];
    let ok = false;
    while(!ok) {
        console.log("")
        console.log("PERSONAL INFO");
        console.log(`First name: ${info[0]}`);
        console.log(`Last name: ${info[1]}`);
        console.log(`Phone: ${info[2]}`);
        console.log(`Gender: ${info[3]}`);
        console.log(`Address: ${info[4]}`);
        console.log(`Medical number: ${currInfo.rows[0].patient_number}`);
        console.log(`Register date: ${currInfo.rows[0].reg_date}`);

        console.log("");

        console.log("CHANGE OPTIONS");
        console.log("1. First name:");
        console.log("2. Last name:");
        console.log("3. Phone number:");
        console.log("4. Gender:");
        console.log("5. Address:");
        console.log("6: Save");
        console.log("7: Back without saving");

        let choice = Number(await rl.question("Choice: " + CYAN));
        process.stdout.write(RESET); 

        if(choice == 1) {
            let newFirstName = await rl.question("New first name: " + CYAN);
            process.stdout.write(RESET); 
            info[0] = newFirstName;

        } else if(choice == 2) {
            let newLastName = await rl.question("New last name: " + CYAN);
            process.stdout.write(RESET); 
            info[1] = newLastName;

        } else if(choice == 3) {
            let newPhone = await rl.question("New phone number(10 dig): " + CYAN);
            process.stdout.write(RESET); 
            info[2] = newPhone;

        } else if(choice == 4) {
            let newGender = await rl.question("New gender(M/F): " + CYAN);
            process.stdout.write(RESET); 
            info[3] = newGender;

        } else if(choice == 5) {
            let newAddress = await rl.question("New address: " + CYAN);
            process.stdout.write(RESET); 
            info[4] = newAddress;

        } else if(choice == 6) {
            try {      
                await client.query("BEGIN");
                await client.query(`UPDATE Person SET first_name = $1, last_name = $2, phone_number = $3 WHERE person_id = $4`,
                                                [info[0], info[1], info[2], user.person_id]);

                await client.query(`UPDATE Patient SET gender = $1, address = $2 WHERE person = $3`,
                    [info[3], info[4], user.person_id]);

                await client.query("COMMIT");
                console.log("Successfully saved");
                ok = true;

            } catch(err) {
                await client.query("ROLLBACK");
                console.log("ERROR", err.message);
            }
        } else if(choice == 7) {
            ok = true;
        } else {
            console.log("Choice dont exist");
        }
        
    }
}
async function seeListOfDocSpec() {
    const list = await client.query(`SELECT spec_id, name, spec_cost
                                    FROM Specialization`);
    console.log("LIST OF SPECIALIZATION");
    console.table(list.rows);
    let choice = Number(await rl.question("Select spec id to search doctors: " + CYAN));
    process.stdout.write(RESET); 


    const listOfDoc = await client.query(`SELECT Doctor.doctor_id, Person.first_name, Person.last_name
                                        FROM Person
                                        INNER JOIN Doctor ON Doctor.person = Person.person_id
                                        WHERE Doctor.spec = $1 AND Doctor.active = true`,
                                        [choice]);
    
    if(listOfDoc.rowCount > 0) {
        console.log("LIST OF DOCTORS");
        console.table(listOfDoc.rows);

    } else {
        console.log("ERROR: No doctor available");
    }


}
async function selectDoctorToBook(user) {
    let curr = await client.query(`SELECT curr_date FROM Setting WHERE set_id = 1`)
    const currDate = curr.rows[0].curr_date;
    console.log(`Current date: ${currDate.toDateString()}`);

    if (currDate.getDay() !== 5) {
        console.log("Booking is only open on fridays.");
    } else {
        let docId = Number(await rl.question("Select doc id(see option 2): " + CYAN));
        process.stdout.write(RESET); 


        const doc = await client.query(`SELECT doctor_id FROM Doctor WHERE doctor_id = $1 AND active = true`, [docId])
        if(doc.rowCount === 0) {
            console.log("ERROR: No active doctor with that id")
            return;
        }

        const freeSlots = await client.query(`
                                            SELECT to_char(slot_date, 'YYYY-MM-DD') AS slot_date, 
                                            to_char(slot_time, 'HH24:MI') AS slot_time
                                            
                                            FROM (
                                                SELECT curr_date + n AS slot_date, slot_time
                                                FROM Setting, generate_series(3,7) AS n,
                                                (VALUES(time '09:00'), (time '09:30'), (time '10:00'), (time '10:30')) AS t(slot_time)
                                                WHERE set_id = 1

                                                EXCEPT 
                                                -- Minus tider läkaren inte är tillgänglig
                                                SELECT slot_date, slot_time
                                                FROM Unavailable_slot
                                                WHERE doctor = $1

                                                EXCEPT
                                                -- Minus tider som redan är bokade
                                                SELECT visit_date, visit_time
                                                FROM Book
                                                WHERE doctor = $1 AND state <> 'cancelled'

                                            ) AS free ORDER BY 1, 2`,
                                            [docId]);
        if(freeSlots.rowCount === 0) {
            console.log("No free slots next week for this doctor");
            return;
        }                                   
    
        console.log("ALL AVAILABLE BOOKING DATES:");
        for(let i = 0; i<freeSlots.rows.length; i++) {
            console.log(`ID:${i+1}, ${freeSlots.rows[i].slot_date}, ${freeSlots.rows[i].slot_time}`)
        }

        let choiceBook = Number(await rl.question("Select ID to book: " + CYAN));
        process.stdout.write(RESET); 

        const book = freeSlots.rows[choiceBook - 1];
        if(!book) {
            console.log("ERROR: Id does not exist");
            return;
        }

        const confirm = await rl.question(`Book ${book.slot_date} ${book.slot_time}? (y/n): ` + CYAN);
        process.stdout.write(RESET); 

        if(confirm.toLocaleLowerCase() !== "y") {
            console.log("Booking cancelled");
            return;
        }

        const userPatient = await client.query(`SELECT patient_id FROM Patient WHERE person = $1`, [user.person_id]);
        const specId = await client.query(`SELECT spec FROM Doctor WHERE doctor_id = $1`,
            [docId]
        );
        const specCost = await client.query(`SELECT spec_cost FROM Specialization WHERE spec_id = $1`,
            [specId.rows[0].spec]
        )

        
        await client.query(`INSERT INTO Book(patient, doctor, state, visit_date, visit_time, book_date, book_cost) values($1, $2, 'booked', $3, $4, 
            (SELECT curr_date FROM Setting WHERE set_id = 1) + LOCALTIME, $5)`, 
            [userPatient.rows[0].patient_id, docId, book.slot_date, book.slot_time, specCost.rows[0].spec_cost])

        console.log(`Succesfully booked ${book.slot_date} ${book.slot_time}`)
    }

}
async function seeAppointments(user) {
    const list = await client.query(`SELECT Person.first_name, Person.last_name, state, to_char(Book.visit_date,'YYYY-MM-DD') as visit_date, to_char(Book.visit_time, 'HH24:MI') as visit_time, book_date, book_cost, name
                                    FROM Book
                                    INNER JOIN Doctor ON Doctor.doctor_id = Book.doctor
                                    INNER JOIN Person ON Person.person_id = Doctor.person
                                    INNER JOIN Specialization ON Specialization.spec_id = Doctor.spec
                                    WHERE Book.patient = $1`,
                                    [user.patient_id]);
    

    if(list.rowCount === 0) {
        console.log("No appointments");
        return;

    } else {
        console.log("APPOINTMENTS:")
        console.table(list.rows)
    }
    


}

async function cancelAppointment(user) {
    const list = await client.query(`SELECT Book.book_id, Person.first_name, Person.last_name, to_char(Book.visit_date,'YYYY-MM-DD') as visit_date, to_char(Book.visit_time, 'HH24:MI') as visit_time, book_date, book_cost, name
                                    FROM Book
                                    INNER JOIN Doctor ON Doctor.doctor_id = Book.doctor
                                    INNER JOIN Person ON Person.person_id = Doctor.person
                                    INNER JOIN Specialization ON Specialization.spec_id = Doctor.spec
                                    WHERE Book.patient = $1 AND Book.state = 'booked'`,
                                    [user.patient_id]);
    if(list.rowCount === 0) {
        console.log("No appointments to cancel");
        return;
    }

    console.log("APPOINTMENTS:")
    console.table(list.rows);

    const bookId = Number(await rl.question(`Select book id to cancel: ` + CYAN));
    process.stdout.write(RESET); 


    try {
        await client.query("BEGIN");

        const cancel = await client.query(`UPDATE Book SET state = 'cancelled'
                            WHERE Book.book_id = $1 AND Book.patient = $2 AND Book.state = 'booked' AND
                                visit_date > (SELECT curr_date FROM Setting WHERE set_id = 1)`,
                            [bookId, user.patient_id]);

        

        if(cancel.rowCount === 0) {
            await client.query("ROLLBACK");          
            console.log("ERROR: Cannot cancel - Must be cancelled least one day before");
        } else {
            await client.query("COMMIT");
            console.log("You have now cancelled the booking");
        }
        

    } catch(err) {
        await client.query("ROLLBACK");
        console.log("ERROR:", err.message);
    }




    
}

async function seeDiagnosisAndPrescription(user) {
    const bookingList = await client.query(`SELECT book_id, state, visit_date, visit_time, book_date
                                            FROM Book
                                            WHERE Book.patient = $1`,
                                            [user.patient_id]);

    if(bookingList.rowCount === 0) {
        console.log("No bookings");
        return;
    }

    let diaPreslist = [];
    for(let book of bookingList.rows) {
        if(book.state === "completed") {
            const j = await client.query(`SELECT to_char(Book.visit_date, 'YYYY-MM-DD') as visit_date, Journal.diagnosis, Prescription.medicine, Prescription.dose, Prescription.num_of_days
                                        FROM Journal
                                        INNER JOIN Book ON Book.book_id = Journal.book
                                        LEFT JOIN Prescription ON Prescription.journal = Journal.journal_id
                                        WHERE Journal.book = $1`,
                                        [book.book_id]) 
            diaPreslist.push(...j.rows);
        }
    }

    if(diaPreslist.length === 0) {
        console.log("No journal found, booking must be complete to see journal");
        return;
    } else {
        for(let p of diaPreslist) {
            console.log(`Date: ${p.visit_date} \nDiagnosis: ${p.diagnosis ? p.diagnosis : "----"}  \nMedicine: ${p.medicine ? p.medicine : "----"} \nDose: ${p.dose ? p.dose : "----"} \nNumber of days: ${p.num_of_days ? p.num_of_days : "----"}`)
            console.log("");
        }
    }



}


/*
ADMIN
HC-A1 Add a specialization (e.g. dentist, cardiologist, psychiatrist) and its visit cost.
HC-A2 Add a doctor: employee number, full name, one specialization and phone number. A new doctor is automatically available in all slots.
HC-A3 Delete a doctor. A doctor who has medical records or upcoming appointments cannot be deleted; the application explains why.
HC-A4 See a list of all registered patients and their information.
HC-A5 See a list of all upcoming appointments.
HC-A6 See all medical records of a specific patient.
HC-A7 See a list of all patients (medical number and full name) and the total cost of their completed visits. The cost is the visit cost at the time of booking.
HC-A8 Set the application's current date (and reset it to today).
HC-A9 Change the visit cost of a specialization. Appointments that are already booked keep their original cost.
HC-A10 See statistics per specialization and month: number of completed visits and total income.
*/


/*
DOCTOR
HC-D1 Define his/her availability (available / not available) for each slot next week. A slot can only be changed if it is not booked.
HC-D2 See a list of his/her upcoming appointments.
HC-D3 See a list of his/her patients and their medical records.
HC-D4 Add a medical record for an appointment: diagnosis, description and prescription. The record is linked to the appointment (doctor, date and time), and the appointment becomes completed.
HC-D5 Cancel a booked appointment. The patient sees that the appointment is cancelled.
*/

/*
Patient
HC-P1 Sign up with medical number (exactly nine digits), first name, last name, gender, address, phone and birthdate. The registration date is recorded automatically. A patient can only register once.
HC-P2 Log in.
HC-P3 See and edit his/her information, except the medical number and the registration date.
HC-P4 See a list of doctors with specialization and visit cost, and search for doctors by specialization.
HC-P5 Select a doctor, see the doctor's free slots next week and book one of them (only on Fridays, see Rules). The date and time of the booking are recorded.
HC-P6 See his/her appointments and their status.
HC-P7 Cancel a future appointment, at the latest the day before. The slot becomes free again.
HC-P8 See the diagnosis and prescription for each previous appointment. (The description is only shown to doctors and admin.)
HC-P9 A patient cannot have two appointments at the same date and time. !!!!!!!!!!!!!!!!!!INTE GJORT, MÅSTE GÖRA, tror det ksk har löst sig (: dubbelkolla!
*/