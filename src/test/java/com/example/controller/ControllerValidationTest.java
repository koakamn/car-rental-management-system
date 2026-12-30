package com.example.controller;

import com.example.controller.exception.GlobalExceptionHandler;
import com.example.entity.Admin;
import com.example.entity.Booking;
import com.example.entity.BookingStatus;
import com.example.entity.Driver;
import com.example.entity.DriverOption;
import com.example.entity.Employees;
import com.example.entity.User;
import com.example.entity.UserStatus;
import com.example.entity.Vehicle;
import com.example.entity.VehicleAvailability;
import com.example.service.AdminService;
import com.example.service.BookingService;
import com.example.service.DriverService;
import com.example.service.EmployeesService;
import com.example.service.UserService;
import com.example.service.VehicleService;
import jakarta.validation.ConstraintViolation;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import java.time.LocalDate;
import java.util.Set;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ControllerValidationTest {

    private static LocalValidatorFactoryBean validator;

    private VehicleService vehicleService;
    private UserService userService;
    private AdminService adminService;
    private EmployeesService employeesService;
    private DriverService driverService;
    private BookingService bookingService;

    private MockMvc vehicleMvc;
    private MockMvc userMvc;
    private MockMvc adminMvc;
    private MockMvc employeeMvc;
    private MockMvc driverMvc;
    private MockMvc bookingMvc;

    @BeforeAll
    static void initValidator() {
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
    }

    @AfterAll
    static void destroyValidator() {
        if (validator != null) {
            validator.destroy();
        }
    }

    @BeforeEach
    void setUp() {
        vehicleService = mock(VehicleService.class);
        userService = mock(UserService.class);
        adminService = mock(AdminService.class);
        employeesService = mock(EmployeesService.class);
        driverService = mock(DriverService.class);
        bookingService = mock(BookingService.class);

        GlobalExceptionHandler handler = new GlobalExceptionHandler();

        vehicleMvc = buildMvc(new VehicleController(vehicleService), handler);
        userMvc = buildMvc(new UserController(userService), handler);
        adminMvc = buildMvc(new AdminController(adminService), handler);
        employeeMvc = buildMvc(new EmployeeController(employeesService), handler);
        driverMvc = buildMvc(new DriverController(driverService), handler);
        bookingMvc = buildMvc(new BookingController(bookingService), handler);
    }

    private MockMvc buildMvc(Object controller, GlobalExceptionHandler handler) {
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(handler)
                .setValidator(validator)
                .build();
    }

    private void expectReadableBadRequest(ResultActions actions, String expectedSubstring) throws Exception {
        actions.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(allOf(
                        containsString(expectedSubstring),
                        not(containsString("Validation failure"))
                )));
    }

    // --- VehicleController ---

    @Test
    void vehicleCreateRejectsBlankAndOverlong() throws Exception {
        expectReadableBadRequest(
                vehicleMvc.perform(post("/api/vehicles")
                        .param("registrationNumber", "   ")
                        .param("modelNumber", "   ")),
                "cannot be empty"
        );
        expectReadableBadRequest(
                vehicleMvc.perform(post("/api/vehicles")
                        .param("registrationNumber", "A".repeat(5000))
                        .param("modelNumber", "M".repeat(5000))),
                "up to"
        );
        verifyNoInteractions(vehicleService);
    }

    @Test
    void vehicleUpdateRejectsBlankAndOverlongAndAllowsPartial() throws Exception {
        expectReadableBadRequest(
                vehicleMvc.perform(put("/api/vehicles/1")
                        .param("registrationNumber", "   ")),
                "cannot be blank"
        );
        expectReadableBadRequest(
                vehicleMvc.perform(put("/api/vehicles/1")
                        .param("modelNumber", "M".repeat(51))),
                "up to 50"
        );
        verifyNoInteractions(vehicleService);

        Vehicle updated = new Vehicle("A123BC", "Porsche 911", VehicleAvailability.AVAILABLE);
        when(vehicleService.updateVehicle(1L, null, "Porsche 911")).thenReturn(updated);

        vehicleMvc.perform(put("/api/vehicles/1")
                        .param("modelNumber", "Porsche 911"))
                .andExpect(status().isOk());

        verify(vehicleService).updateVehicle(1L, null, "Porsche 911");
    }

    @Test
    void vehicleGetRejectsNonPositiveId() throws Exception {
        expectReadableBadRequest(
                vehicleMvc.perform(get("/api/vehicles/0")),
                "must be positive"
        );
        verifyNoInteractions(vehicleService);
    }

    // --- UserController ---

    @Test
    void userCreateRejectsBlankInvalidEmailOverlongAndFutureDob() throws Exception {
        String validDob = LocalDate.now().minusYears(25).toString();
        String futureDob = LocalDate.now().plusDays(1).toString();

        expectReadableBadRequest(
                userMvc.perform(post("/api/users")
                        .param("name", "   ")
                        .param("contactNumber", "   ")
                        .param("email", "   ")
                        .param("dateOfBirth", validDob)),
                "cannot be empty"
        );
        expectReadableBadRequest(
                userMvc.perform(post("/api/users")
                        .param("name", "Alice")
                        .param("contactNumber", "1234567890")
                        .param("email", "abc")
                        .param("dateOfBirth", validDob)),
                "Invalid email format"
        );
        expectReadableBadRequest(
                userMvc.perform(post("/api/users")
                        .param("name", "N".repeat(21))
                        .param("contactNumber", "1".repeat(13))
                        .param("email", "a".repeat(45) + "@ex.com")
                        .param("dateOfBirth", validDob)),
                "up to"
        );
        expectReadableBadRequest(
                userMvc.perform(post("/api/users")
                        .param("name", "Alice")
                        .param("contactNumber", "1234567890")
                        .param("email", "alice@example.com")
                        .param("dateOfBirth", futureDob)),
                "in the past"
        );
        verifyNoInteractions(userService);
    }

    @Test
    void userUpdateRejectsBlankInvalidEmailAndAllowsPartial() throws Exception {
        expectReadableBadRequest(
                userMvc.perform(put("/api/users/1")
                        .param("name", "   ")),
                "cannot be blank"
        );
        expectReadableBadRequest(
                userMvc.perform(put("/api/users/1")
                        .param("email", "abc")),
                "Invalid email format"
        );
        verifyNoInteractions(userService);

        User updated = new User("Alice", "1234567890", "alice@example.com", LocalDate.of(1995, 5, 5), UserStatus.ACTIVE);
        when(userService.updateUser(1L, "Alice", null, null)).thenReturn(updated);

        userMvc.perform(put("/api/users/1")
                        .param("name", "Alice"))
                .andExpect(status().isOk());

        verify(userService).updateUser(1L, "Alice", null, null);
    }

    @Test
    void userGetRejectsNegativeId() throws Exception {
        expectReadableBadRequest(
                userMvc.perform(get("/api/users/-1")),
                "must be positive"
        );
        verifyNoInteractions(userService);
    }

    // --- AdminController ---

    @Test
    void adminCreateRejectsBlankInvalidEmailAndOverlong() throws Exception {
        expectReadableBadRequest(
                adminMvc.perform(post("/api/admins")
                        .param("name", "   ")
                        .param("contactNumber", "1234567890")
                        .param("email", "admin@example.com")),
                "cannot be empty"
        );
        expectReadableBadRequest(
                adminMvc.perform(post("/api/admins")
                        .param("name", "Admin")
                        .param("contactNumber", "1234567890")
                        .param("email", "abc")),
                "Invalid email format"
        );
        expectReadableBadRequest(
                adminMvc.perform(post("/api/admins")
                        .param("name", "A".repeat(21))
                        .param("contactNumber", "1".repeat(13))
                        .param("email", "a".repeat(45) + "@ex.com")),
                "up to"
        );
        verifyNoInteractions(adminService);
    }

    @Test
    void adminUpdateRejectsInvalidAndAllowsPartialAndDeleteRejectsZeroId() throws Exception {
        expectReadableBadRequest(
                adminMvc.perform(put("/api/admins/1")
                        .param("name", "   ")),
                "cannot be blank"
        );
        expectReadableBadRequest(
                adminMvc.perform(put("/api/admins/1")
                        .param("email", "abc")),
                "Invalid email format"
        );
        expectReadableBadRequest(
                adminMvc.perform(delete("/api/admins/0")),
                "must be positive"
        );
        verifyNoInteractions(adminService);

        Admin updated = new Admin("Admin", "1234567890", "new@example.com");
        when(adminService.updateAdmin(1L, null, null, "new@example.com")).thenReturn(updated);

        adminMvc.perform(put("/api/admins/1")
                        .param("email", "new@example.com"))
                .andExpect(status().isOk());

        verify(adminService).updateAdmin(1L, null, null, "new@example.com");
    }

    // --- EmployeeController ---

    @Test
    void employeeCreateAndUpdateAndAssignDriverValidateInputs() throws Exception {
        expectReadableBadRequest(
                employeeMvc.perform(post("/api/employees")
                        .param("email", "   ")
                        .param("name", "   ")
                        .param("contactNumber", "   ")),
                "cannot be empty"
        );
        expectReadableBadRequest(
                employeeMvc.perform(post("/api/employees")
                        .param("email", "abc")
                        .param("name", "Emp")
                        .param("contactNumber", "1234567890")),
                "Invalid email format"
        );
        expectReadableBadRequest(
                employeeMvc.perform(post("/api/employees")
                        .param("email", "e".repeat(35) + "@ex.com")
                        .param("name", "N".repeat(41))
                        .param("contactNumber", "1".repeat(13))),
                "up to"
        );
        expectReadableBadRequest(
                employeeMvc.perform(put("/api/employees/1")
                        .param("name", "   ")),
                "cannot be blank"
        );
        expectReadableBadRequest(
                employeeMvc.perform(put("/api/employees/1")
                        .param("email", "abc")),
                "Invalid email format"
        );
        expectReadableBadRequest(
                employeeMvc.perform(patch("/api/employees/assignDriver")
                        .param("driverId", "0")
                        .param("bookingId", "1")),
                "must be positive"
        );
        expectReadableBadRequest(
                employeeMvc.perform(patch("/api/employees/assignDriver")
                        .param("driverId", "1")
                        .param("bookingId", "-1")),
                "must be positive"
        );
        verifyNoInteractions(employeesService);
    }

    // --- DriverController ---

    @Test
    void driverCreateRejectsBlankOverlongAndUnderage() throws Exception {
        expectReadableBadRequest(
                driverMvc.perform(post("/api/drivers")
                        .param("name", "   ")
                        .param("contactNumber", "1234567890")
                        .param("age", "30")
                        .param("residence", "   ")
                        .param("driverLicenseNumber", "   ")),
                "cannot be empty"
        );
        expectReadableBadRequest(
                driverMvc.perform(post("/api/drivers")
                        .param("name", "Bob")
                        .param("contactNumber", "1234567890")
                        .param("age", "30")
                        .param("residence", "R".repeat(51))
                        .param("driverLicenseNumber", "L".repeat(31))),
                "up to"
        );
        expectReadableBadRequest(
                driverMvc.perform(post("/api/drivers")
                        .param("name", "Bob")
                        .param("contactNumber", "1234567890")
                        .param("age", "17")
                        .param("residence", "Almaty")
                        .param("driverLicenseNumber", "AB123456")),
                "at least 18"
        );
        verifyNoInteractions(driverService);
    }

    @Test
    void driverUpdateRejectsBlankOverlongAllowsPartialAndFeeRejectsZero() throws Exception {
        expectReadableBadRequest(
                driverMvc.perform(put("/api/drivers/1")
                        .param("residence", "   ")),
                "cannot be blank"
        );
        expectReadableBadRequest(
                driverMvc.perform(put("/api/drivers/1")
                        .param("driverLicenseNumber", "L".repeat(31))),
                "up to 30"
        );
        expectReadableBadRequest(
                driverMvc.perform(get("/api/drivers/fee")
                        .param("rentalDays", "0")),
                "greater than 0"
        );
        verifyNoInteractions(driverService);

        Driver updated = new Driver("Bob", "1234567890", 30, "Astana", "AB123456");
        when(driverService.updateDriver(1L, null, "Astana", null)).thenReturn(updated);

        driverMvc.perform(put("/api/drivers/1")
                        .param("residence", "Astana"))
                .andExpect(status().isOk());

        verify(driverService).updateDriver(1L, null, "Astana", null);
    }

    // --- BookingController ---

    @Test
    void bookingCreateAndPatchValidateParameters() throws Exception {
        String today = LocalDate.now().toString();
        String yesterday = LocalDate.now().minusDays(1).toString();
        String tomorrow = LocalDate.now().plusDays(1).toString();

        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "0")
                        .param("vehicleId", "1")
                        .param("bookingDate", today)
                        .param("timing", tomorrow)
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "100")),
                "must be positive"
        );
        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "-1")
                        .param("bookingDate", today)
                        .param("timing", tomorrow)
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "100")),
                "must be positive"
        );
        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "1")
                        .param("bookingDate", today)
                        .param("timing", tomorrow)
                        .param("driverOption", "WITH_DRIVER")
                        .param("driverId", "0")
                        .param("dailyPrice", "100")),
                "must be positive"
        );
        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "1")
                        .param("bookingDate", today)
                        .param("timing", tomorrow)
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "0")),
                "greater than 0"
        );
        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "1")
                        .param("bookingDate", yesterday)
                        .param("timing", tomorrow)
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "100")),
                "in the past"
        );
        expectReadableBadRequest(
                bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "1")
                        .param("bookingDate", today)
                        .param("timing", today)
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "100")),
                "in the future"
        );
        expectReadableBadRequest(
                bookingMvc.perform(patch("/api/bookings/0/cancel")),
                "must be positive"
        );
        expectReadableBadRequest(
                bookingMvc.perform(patch("/api/bookings/-1/complete")),
                "must be positive"
        );
        verifyNoInteractions(bookingService);

        LocalDate start = LocalDate.now();
        LocalDate end = start.plusDays(2);
        Booking created = new Booking(start, new Vehicle("A123BC", "BMW M3", VehicleAvailability.AVAILABLE),
                DriverOption.SELF_DRIVE, 200L, end, null, BookingStatus.ACTIVE);
        when(bookingService.createBooking(1L, 1L, start, end, DriverOption.SELF_DRIVE, null, 100))
                .thenReturn(created);

        bookingMvc.perform(post("/api/bookings")
                        .param("userId", "1")
                        .param("vehicleId", "1")
                        .param("bookingDate", start.toString())
                        .param("timing", end.toString())
                        .param("driverOption", "SELF_DRIVE")
                        .param("dailyPrice", "100"))
                .andExpect(status().isCreated());

        verify(bookingService).createBooking(1L, 1L, start, end, DriverOption.SELF_DRIVE, null, 100);
    }

    // --- Entity Validation ---

    @Test
    void vehicleAndDriverEntitiesEnforceConstraints() {
        Vehicle invalidVehicle = new Vehicle("   ", "M".repeat(51), null);
        Set<ConstraintViolation<Vehicle>> vehicleViolations = validator.validate(invalidVehicle);
        assertFalse(vehicleViolations.isEmpty());
        assertTrue(vehicleViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("registrationNumber")));
        assertTrue(vehicleViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("modelNumber")));
        assertTrue(vehicleViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("availability")));

        Vehicle tooLongReg = new Vehicle("R".repeat(21), "BMW X5", VehicleAvailability.AVAILABLE);
        assertTrue(validator.validate(tooLongReg).stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("registrationNumber")));

        Driver invalidDriver = new Driver("Bob", "1234567890", 17, "   ", "   ");
        Set<ConstraintViolation<Driver>> driverViolations = validator.validate(invalidDriver);
        assertFalse(driverViolations.isEmpty());
        assertTrue(driverViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("age")));
        assertTrue(driverViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("residence")));
        assertTrue(driverViolations.stream().anyMatch(v -> v.getPropertyPath().toString().equals("driverLicenseNumber")));
    }
}
