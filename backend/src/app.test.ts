import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import request from "supertest";
import { createApiApp } from "./app.js";
import { createVehicleListing, initializeDatabase, seedDatabase } from "./database.js";
import { createTestPool } from "./test-db.js";
import { createSessionToken } from "./auth.js";

const db = createTestPool();
const app = createApiApp({ db, adminEmail: "admin@example.test", adminPassword: "correct-local-password",
  sessionSecret: "test-secret-that-is-long-enough", adminOrigin: "http://localhost:5173", publicOrigin:"https://public.example.test" });
beforeAll(async () => { await initializeDatabase(db); await seedDatabase(db); });
afterAll(async () => { await db.end(); });

describe("inventory and admin API", () => {
  it("serves only available rental sample machines to the public", async () => {
    const response = await request(app).get("/api/machines?mode=rent").expect(200);
    expect(response.body.machines).toHaveLength(5);
    expect(response.body.machines.every((machine: { forRent: boolean; status: string }) => machine.forRent && machine.status === "available")).toBe(true);
  });

  it("serves the bundled Anika logo for a vehicle with no uploaded photos", async () => {
    const vehicles = await request(app).get("/api/machines?mode=sale").expect(200);
    const vehicle = vehicles.body.machines[0] as { id: string };
    const listing = await request(app).get(`/api/vehicles/${vehicle.id}?mode=sale`).expect(200);
    expect(listing.body.vehicle.photos).toEqual(["/api/default-vehicle-image"]);
    const image = await request(app).get(listing.body.vehicle.photos[0]).expect(200).expect("Content-Type", /image\/png/)
      .expect("Cross-Origin-Resource-Policy", "cross-origin");
    expect(image.body.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  });

  it("stores the default Anika logo in a new listing when no photo is uploaded", async () => {
    const client = request.agent(app);
    await client.post("/api/admin/login").send({ email: "admin@example.test", password: "correct-local-password" }).expect(200);
    const created = await client.post("/api/admin/vehicles?mode=rent").send({
      registrationNumber: "DEFAULT-LOGO-1", companyName: "Test Make", vehicleName: "Logo Crane",
      category: "Cranes", specifications: { capacity: "25 tonnes" }, description: "Default image test",
      rentPerHour: 1000, status: "available",
    }).expect(201);
    const vehicleId = created.body.vehicle.id as string;
    const stored = await db.query<{ vehicle_images: Buffer[] }>("SELECT vehicle_images FROM rental_vehicles WHERE id=$1", [vehicleId]);
    const defaultLogo = await readFile(resolve(process.cwd(), "assets", "AnikaCraneslogo.png"));
    expect(stored.rows[0].vehicle_images[0]).toEqual(defaultLogo);
    const photo = await request(app).get(created.body.vehicle.photos[0]).expect(200).expect("Content-Type", /image\/png/);
    expect(photo.body).toEqual(defaultLogo);
    await db.query("DELETE FROM rental_vehicles WHERE id=$1", [vehicleId]);
  });

  it("protects admin inventory and supports sign-in, edit access, and sign-out", async () => {
    await request(app).get("/api/admin/machines").expect(401);
    const client = request.agent(app);
    await client.post("/api/admin/login").send({ email: "admin@example.test", password: "wrong" }).expect(401);
    const login=await client.post("/api/admin/login").send({ email: "admin@example.test", password: "correct-local-password" }).expect(200);
    expect(login.headers["set-cookie"][0]).toContain("SameSite=Strict");
    const machines = await client.get("/api/admin/machines").expect(200);
    expect(machines.body.machines).toHaveLength(10);
    await client.post("/api/admin/logout").expect(204);
    await client.get("/api/admin/machines").expect(401);
  });

  it("allows browser API requests from the configured public website origin", async()=>{
    const response=await request(app).get("/api/machines?mode=rent").set("Origin","https://public.example.test").expect(200);
    expect(response.headers["access-control-allow-origin"]).toBe("https://public.example.test");
  });

  it("uses same-site cookies for co-hosted Admin and preserves the old Vercel Admin during cutover",async()=>{
    const productionApp=createApiApp({db,adminEmail:"admin@example.test",adminPassword:"correct-local-password",
      sessionSecret:"test-secret-that-is-long-enough",adminOrigin:"https://admin.example.test",
      legacyAdminOrigin:"https://anika-enterprices.vercel.app",publicOrigin:"https://public.example.test",production:true});
    await request(productionApp).post("/api/admin/login").set("Origin","https://public.example.test")
      .send({email:"admin@example.test",password:"correct-local-password"}).expect(403);
    const login=await request(productionApp).post("/api/admin/login").set("Origin","https://admin.example.test")
      .send({email:"admin@example.test",password:"correct-local-password"}).expect(200);
    expect(login.headers["set-cookie"][0]).toContain("SameSite=Lax");
    expect(login.headers["set-cookie"][0]).toContain("Secure");
    const legacy=request.agent(productionApp);
    const legacyLogin=await legacy.post("/api/admin/login").set("Origin","https://anika-enterprices.vercel.app")
      .send({email:"admin@example.test",password:"correct-local-password"}).expect(200);
    expect(legacyLogin.headers["set-cookie"][0]).toContain("SameSite=None");
    const token=createSessionToken("admin@example.test","test-secret-that-is-long-enough");
    await legacy.post("/api/admin/logout").set("Origin","https://anika-enterprices.vercel.app")
      .set("Cookie",`anika_admin_session=${token}`).expect(204);
    await request(productionApp).post("/api/admin/logout").set("Origin","https://public.example.test").expect(403);
  });

  it("stores a public query and lets an admin solve it", async () => {
    const machine = (await request(app).get("/api/machines?mode=rent").expect(200)).body.machines[0] as { id: string };
    await db.query("UPDATE rental_vehicles SET registration_number = $1 WHERE id = $2", ["UP32XY7788", machine.id]);
    const submitted = await request(app).post("/api/enquiries").send({
      name: "Asha Kumar", phone: "+91 90000 11111", whatsapp: "+91 90000 11111", email: "asha@example.test",
      vehicleId: machine.id, type: "rental", details: "Need a crane for a bridge project.", location: "Lucknow",
    }).expect(201);
    expect(submitted.body.enquiry.status).toBe("live");

    await request(app).get("/api/admin/enquiries").expect(401);
    const client = request.agent(app);
    await client.post("/api/admin/login").send({ email: "admin@example.test", password: "correct-local-password" }).expect(200);
    const inbox = await client.get("/api/admin/enquiries").expect(200);
    const query = inbox.body.enquiries.find((item: { id: string }) => item.id === submitted.body.enquiry.id);
    expect(query).toMatchObject({ type: "rental", status: "live", registrationNumber: "UP32XY7788", phone: "+919000011111", name: "Asha Kumar" });

    const solved = await client.patch(`/api/admin/enquiries/${query.id}/status`).send({ status: "solved" }).expect(200);
    expect(solved.body.enquiry.status).toBe("solved");
    expect(solved.body.enquiry.solvedAt).toBeTruthy();
  });

  it("requires admin auth and stores a PDF binary retrievable through the vehicle file endpoint", async () => {
    const vehicle = (await request(app).get("/api/machines?mode=sale").expect(200)).body.machines[0] as { id: string };
    const pdf = Buffer.from("%PDF-1.7\nDummy brochure\n%%EOF");
    await request(app).post(`/api/admin/vehicles/${vehicle.id}/files`).send({ files: [{ kind: "brochure", name: "spec.pdf", mimeType: "application/pdf", dataBase64: pdf.toString("base64") }] }).expect(401);
    const client = request.agent(app);
    await client.post("/api/admin/login").send({ email: "admin@example.test", password: "correct-local-password" }).expect(200);
    const saved = await client.post(`/api/admin/vehicles/${vehicle.id}/files`).send({ files: [{ kind: "brochure", name: "spec.pdf", mimeType: "application/pdf", dataBase64: pdf.toString("base64") }] }).expect(201);
    const file = saved.body.files[0] as { id: string; url: string; fileKind: string };
    expect(file.fileKind).toBe("brochure");
    const downloaded = await request(app).get(file.url).expect(200).expect("Content-Type", "application/pdf");
    expect(downloaded.body.toString()).toBe(pdf.toString());
  });

  it("deletes linked rental and sale listings together", async () => {
    const draft = { registrationNumber:"DEL-LINK-01",companyName:"Test Make",vehicleName:"Test Crane",category:"Cranes",
      specifications:{capacity:"40 tonnes"},operationalHours:100,description:"Delete test",rentPerHour:800,price:900000,
      unitsAvailable:1,status:"available" as const,vehicleImages:[],brochurePdf:null,brochureFilename:null };
    const rental=await createVehicleListing(db,"rent",draft);
    await createVehicleListing(db,"sale",draft);
    const client=request.agent(app);
    await client.post("/api/admin/login").send({email:"admin@example.test",password:"correct-local-password"}).expect(200);
    await client.delete(`/api/admin/vehicles/${rental.id}`).expect(204);
    const remaining=await db.query("SELECT registration_number FROM rental_vehicles WHERE registration_number=$1 UNION ALL SELECT registration_number FROM sale_vehicles WHERE registration_number=$1",[draft.registrationNumber]);
    expect(remaining.rowCount).toBe(0);
  });

  it("updates vehicle details and image through the canonical admin endpoint", async () => {
    const listing=(await request(app).get("/api/machines?mode=sale").expect(200)).body.machines[0] as {
      id:string;registrationNumber:string;brand:string;name:string;category:string;description:string;specifications:Record<string,string>;
      hours:number|null;status:string;salePrice:number|null;unitsAvailable:number;
    };
    const client=request.agent(app);
    await client.post("/api/admin/login").send({email:"admin@example.test",password:"correct-local-password"}).expect(200);
    const replacement=Buffer.from([137,80,78,71,13,10,26,10]);
    const updated=await client.put(`/api/admin/vehicles/${listing.id}?mode=sale`).send({registrationNumber:listing.registrationNumber,
      companyName:listing.brand,vehicleName:listing.name,category:listing.category,description:listing.description,
      specifications:listing.specifications,operationalHours:listing.hours,status:listing.status,rentPerHour:null,price:listing.salePrice,
      unitsAvailable:listing.unitsAvailable,vehicleImagesBase64:[replacement.toString("base64")] }).expect(200);
    const photoUrl=updated.body.vehicle.photos[0] as string;
    await request(app).get(photoUrl).expect(200).expect("Content-Type","image/png").expect("Cross-Origin-Resource-Policy","cross-origin");
  });

  it("keeps an uploaded photo when an admin saves vehicle details without selecting a replacement", async () => {
    const photo = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const vehicle = await createVehicleListing(db, "sale", {
      registrationNumber: "KEEP-PHOTO-01", companyName: "Test Make", vehicleName: "Keep Photo Crane",
      category: "Cranes", specifications: {}, operationalHours: null, description: "Photo retention test",
      rentPerHour: null, price: 500000, unitsAvailable: 1, status: "available", vehicleImages: [photo],
      brochurePdf: null, brochureFilename: null,
    });
    const token = createSessionToken("admin@example.test", "test-secret-that-is-long-enough");
    await request(app).put(`/api/admin/vehicles/${vehicle.id}?mode=sale`).set("Cookie", `anika_admin_session=${token}`).send({
      registrationNumber: vehicle.registrationNumber, companyName: vehicle.companyName, vehicleName: vehicle.vehicleName,
      category: vehicle.category, specifications: vehicle.specifications, operationalHours: vehicle.operationalHours,
      description: vehicle.description, rentPerHour: null, price: vehicle.price, unitsAvailable: vehicle.unitsAvailable,
      status: vehicle.status,
    }).expect(200);

    const updated = await request(app).get(`/api/vehicles/${vehicle.id}?mode=sale`).expect(200);
    const downloaded = await request(app).get(updated.body.vehicle.photos[0]).expect(200);
    expect(downloaded.body).toEqual(photo);
  });

  it("blocks deleting vehicles that have rental history", async () => {
    const rental=await createVehicleListing(db,"rent",{registrationNumber:"DEL-HISTORY-01",companyName:"Test Make",vehicleName:"History Crane",
      category:"Cranes",specifications:{},operationalHours:null,description:"History guard",rentPerHour:null,price:null,unitsAvailable:null,
      status:"available",vehicleImages:[],brochurePdf:null,brochureFilename:null});
    const userId=crypto.randomUUID();
    await db.query("INSERT INTO users(id,name,phone_number,created_at,updated_at) VALUES($1,$2,$3,NOW(),NOW())",[userId,"Test User","+919999999999"]);
    await db.query("INSERT INTO rented_history(vehicle_id,registration_number,user_id,start_date,end_date) VALUES($1,$2,$3,$4,$5)",
      [rental.id,rental.registrationNumber,userId,"2026-01-01","2026-01-02"]);
    const client=request.agent(app);
    await client.post("/api/admin/login").send({email:"admin@example.test",password:"correct-local-password"}).expect(200);
    await client.delete(`/api/admin/vehicles/${rental.id}`).expect(409);
  });

  it("protects and exposes rental and sale history operations to admins", async () => {
    await request(app).get("/api/admin/history/rentals").expect(401);
    const rental=await createVehicleListing(db,"rent",{registrationNumber:"HISTORY-RENT-API",companyName:"Test Make",vehicleName:"History Rental",
      category:"Cranes",specifications:{},operationalHours:null,description:"History route",rentPerHour:1000,price:null,unitsAvailable:null,
      status:"available",vehicleImages:[],brochurePdf:null,brochureFilename:null});
    const sale=await createVehicleListing(db,"sale",{registrationNumber:"HISTORY-SALE-API",companyName:"Test Make",vehicleName:"History Sale",
      category:"Cranes",specifications:{capacity:"20t"},operationalHours:null,description:"History route",rentPerHour:null,price:500000,unitsAvailable:1,
      status:"available",vehicleImages:[],brochurePdf:null,brochureFilename:null});
    const cookie=`anika_admin_session=${createSessionToken("admin@example.test","test-secret-that-is-long-enough")}`;
    const rentalRecord=await request(app).post("/api/admin/history/rentals").set("Cookie",cookie).send({vehicleId:rental.id,name:"Rental Customer",phone:"+91 90000-12345",
      paidAmount:15000,startDate:"2026-03-01",endDate:"2026-03-03"}).expect(201);
    expect(rentalRecord.body.history.registrationNumber).toBe(rental.registrationNumber);
    await request(app).get("/api/admin/history/rentals").set("Cookie",cookie).expect(200).expect(({body})=>expect(body.history.some((record:{id:string})=>record.id===rentalRecord.body.history.id)).toBe(true));
    const saleRecord=await request(app).post("/api/admin/history/sales").set("Cookie",cookie).send({vehicleId:sale.id,name:"Sale Customer",phone:"+91 90000-98765",
      finalPrice:475000,soldDate:"2026-03-02"}).expect(201);
    expect(saleRecord.body.remainingUnits).toBe(0);
    await request(app).get("/api/admin/history/sales").set("Cookie",cookie).expect(200).expect(({body})=>expect(body.history.some((record:{id:string})=>record.id===saleRecord.body.history.id)).toBe(true));
  });
});
