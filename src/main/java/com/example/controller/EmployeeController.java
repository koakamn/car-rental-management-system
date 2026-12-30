package com.example.controller;

import com.example.entity.Employees;
import com.example.service.EmployeesService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeesService employeeService;

    public EmployeeController(EmployeesService employeeService) {
        this.employeeService = employeeService;
    }

    @PostMapping
    public ResponseEntity<Employees> createEmployee(
            @RequestParam
            @NotBlank(message = "Email cannot be empty")
            @Email(message = "Invalid email format")
            @Size(max = 40, message = "Email must be up to 40 characters")
            String email,
            @RequestParam
            @NotBlank(message = "Name cannot be empty")
            @Size(max = 40, message = "Name must be up to 40 characters")
            String name,
            @RequestParam
            @NotBlank(message = "Contact number cannot be empty")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber) {
        Employees createdEmployee = employeeService.createEmployee(email, name, contactNumber);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdEmployee);
    }

    @GetMapping
    public ResponseEntity<List<Employees>> getAllEmployees() {
        List<Employees> employees = employeeService.getAllEmployees();
        return ResponseEntity.ok(employees);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Employees> getEmployee(@PathVariable @Positive(message = "Employee id must be positive") long id) {
        Employees employee = employeeService.getEmployee(id);
        return ResponseEntity.ok(employee);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Employees> updateEmployee(
            @PathVariable @Positive(message = "Employee id must be positive") long id,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Email cannot be blank")
            @Email(message = "Invalid email format")
            @Size(max = 40, message = "Email must be up to 40 characters")
            String email,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Name cannot be blank")
            @Size(max = 40, message = "Name must be up to 40 characters")
            String name,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Contact number cannot be blank")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber) {
        Employees updatedEmployee = employeeService.updateEmployee(id, email, name, contactNumber);
        return ResponseEntity.ok(updatedEmployee);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEmployee(@PathVariable @Positive(message = "Employee id must be positive") long id) {
        employeeService.deleteEmployee(id);
        return ResponseEntity
                .noContent()
                .build();
    }

    @PatchMapping("/assignDriver")
    public ResponseEntity<Void> assignDriverToBooking(
            @RequestParam @Positive(message = "Driver id must be positive") long driverId,
            @RequestParam @Positive(message = "Booking id must be positive") long bookingId) {
        employeeService.assignDriverToBooking(driverId, bookingId);
        return ResponseEntity
                .noContent()
                .build();
    }


}
