process.loadEnvFile('.env');
import pg from "pg";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = readline.createInterface({ input, output });


/*
console.log('Kör från mappen:', process.cwd());
console.log(process.env.PASSWORD);
*/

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
                                        WHERE Person.login_id=$1 AND Person.password=$2 AND (Doctor.active IS NULL OR Doctor.active = true)`,
                                        [loginId, password]);
    
        if(user.rowCount === 1) {
            console.log(`Welcome ${user.rows[0].first_name}!`);   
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
                                break;
                            } 
                            case 7: {
                                break;
                            }
                            case 8: {
                                break;
                            }
                            case 9: {
                                break;
                            }    
                            case 10: {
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
                               
                                break;
                            }
                            case 2: { 
                                                
                                break; 
                            }   
                            case 3: {
                               
                                break;
                            }
                            case 4: {
                               
                                break;
                            }
                            case 5: {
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
                                break; 
                            }   
                            case 3: {
                                break;
                            }
                            case 4: {
                                break;
                            }
                            case 5: {
                                break;
                            }
                            case 6: {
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
    console.log("LOGIN");
    const loginId = await rl.question("ID: " + CYAN);
    process.stdout.write(RESET); //färg
    const password = await rl.question("PASSWORD: " + CYAN);
    process.stdout.write(RESET); //färg
    console.log("");


    return {loginId, password};

}

async function viewMenyRole(role) {
    let ok = false
    let choice;

    console.log("");
    console.log("-----MENU-----");
    if(role === "admin") {
        console.log("1: ADD SPECIALIZATION"); //
        console.log("2: ADD DOCTOR:"); //
        console.log("3: DELETE DOCTOR:"); //
        console.log("4: SEE LIST OF ALL REGISTERED PATIENTS:"); //
        console.log("5: SEE LIST OF ALL UPCOMING APPOINTMENTS:"); //
        console.log("6: SEE ALL MEDIACAL RECORDS OF SPECIFIC PATIENT:");
        console.log("7: LIST OF PATIENTS MEDICAL INFORMATION:");
        console.log("8: SET CURRENT DATE:");
        console.log("9: SET VISIT COST OF SPECIALIZATION:");
        console.log("10: STATISTICS:");
        console.log("11: LOG OUT:");
        


        while(!ok) {
            choice = Number(await rl.question("CHOICE: " + CYAN));
            process.stdout.write(RESET); //färg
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
                    console.log("Correct choice")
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
            process.stdout.write(RESET); //färg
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

        console.log("1: EDIT PERSONAL INFORMATION");//*
        console.log("2: SEE LIST OF DOCTORS(--SEARCH--)");
        console.log("3: SELECT DOCTOR TO BOOK");
        console.log("4: SEE APPOINTMENTS");
        console.log("5: CANCEL APPOINTMENT");
        console.log("6: SEE DIAGNOSIS AND PRESCRIPTION");
        console.log("7: LOG OUT:");


        while(!ok) {
            choice = Number(await rl.question("CHOICE: " + CYAN));
            process.stdout.write(RESET); //färg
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
    let nameSpec = await rl.question("Name of the specialization: ");
    let costSpec = Number(await rl.question("Cost: "));
    const res1 = await client.query(`INSERT INTO Specialization(name, spec_cost) values($1, $2)`,
                                    [nameSpec,costSpec]);
    if(res1.rowCount === 1) {
        console.log("");
        console.log("Specialization added!");
    }
}
async function addDoctor() {
    let firstName = await rl.question("First name of doctor: ");
    let lastName = await rl.question("Last name: ");

    const resLoginId = await client.query(`SELECT MAX(login_id) + 1 AS next_id FROM Person WHERE role = 'doctor'`);
    console.log(`Doctors login id will be ${Number(resLoginId.rows[0].next_id)}`);

    let pass = await rl.question("Password(minimum 8 char): ");
    let phoneNumber = await rl.question("Phone number (10 dig): ");

    console.log("SELECT A SPECIALIZATION ID: ")
    const resSpec = await client.query(`SELECT spec_id, name FROM Specialization`);
    console.log(resSpec.rows);
    let specId = Number(await rl.question("Spec ID: "));

    let empNum = await rl.question("Employer number (must look like EMPxxx): ");

    //Behövs för att tänk om det gick att göra en person men ej doctor.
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

    let docId = Number(await rl.question("Enter doctor id to delete: "));
    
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
            console.log("ERROR: No doctor with that id")
        } else {
            console.log("Succesfully deactivated doctor");
        }
    } else {
        console.log("ERROR: Cannot delete doctor who have appointments left")
    }


}

async function seeListRegPatients() {
    const res = await client.query(`
                                    SELECT Patient.patient_id, Person.first_name, Person.last_name,
                                    Patient.gender, Patient.address, Person.phone_number, Patient.birth_date, Patient.reg_date
                                    FROM Patient
                                    INNER JOIN Person ON Patient.person = Person.person_id`);

    console.log(res.rows)
}

async function seeListOfAllUppcomingAppointments() {

    const res = await client.query(`
                                    SELECT Book.visit_date, Book.visit_time,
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

//DOCTOR

//PATIENT
async function editPersonalInfo(user) {
    let currInfo = await client.query(`SELECT Person.first_name, Person.last_name, Person.phone_number, Patient.gender, Patient.address 
                                FROM Person
                                INNER JOIN Patient ON Patient.person = Person.person_id
                                WHERE Person_id = $1`,
                                [user.person_id]);

    let info = [currInfo.rows[0].first_name, currInfo.rows[0].last_name, currInfo.rows[0].phone_number, currInfo.rows[0].gender,currInfo.rows[0].address];
    let ok = false;
    while(!ok) {
        console.log("Personal info");
        console.log(`First name: ${info[0]}`);
        console.log(`Last name: ${info[1]}`);
        console.log(`Phone: ${info[2]}`);
        console.log(`Gender: ${info[3]}`);
        console.log(`Address: ${info[4]}`);
        console.log("");

        console.log("Change options");
        console.log("1. First name:");
        console.log("2. Last name:");
        console.log("3. Phone number:");
        console.log("4. Gender:");
        console.log("5. Address:");
        console.log("6: Save");
        console.log("7: Back without saving");

        let choice = Number(await rl.question("Choice: "));
        if(choice == 1) {
            let newFirstName = await rl.question("New first name: ");
            info[0] = newFirstName;
        } else if(choice == 2) {
            let newLastName = await rl.question("New last name: ");
            info[1] = newLastName;
        } else if(choice == 3) {
            let newPhone = await rl.question("New phone number(10 dig): ");
            info[2] = newPhone;
        } else if(choice == 4) {
            let newGender = await rl.question("New gender(M/F): ");
            info[3] = newGender;
        } else if(choice == 5) {
            let newAddress = await rl.question("New address: ");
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
HC-P9 A patient cannot have two appointments at the same date and time.
*/