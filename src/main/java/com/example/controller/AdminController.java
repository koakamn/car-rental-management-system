package com.example.controller;

import com.example.entity.Admin;
import com.example.service.AdminService;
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
@RequestMapping("/api/admins")
public class AdminController {
    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Admin> getAdmin(@PathVariable @Positive(message = "Admin id must be positive") long id) {
        Admin admin = adminService.getAdmin(id);
        return ResponseEntity.ok(admin);
    }

    @GetMapping
    public ResponseEntity<List<Admin>> getAdmins() {
        List<Admin> admins = adminService.getAllAdmins();
        return ResponseEntity.ok(admins);
    }

    @PostMapping
    public ResponseEntity<Admin> createAdmin(
            @RequestParam
            @NotBlank(message = "Name cannot be empty")
            @Size(max = 20, message = "Name must be up to 20 characters")
            String name,
            @RequestParam
            @NotBlank(message = "Contact number cannot be empty")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber,
            @RequestParam
            @NotBlank(message = "Email cannot be empty")
            @Email(message = "Invalid email format")
            @Size(max = 50, message = "Email must be up to 50 characters")
            String email) {
        Admin admin = adminService.createAdmin(name, contactNumber, email);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(admin);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Admin> updateAdmin(
            @PathVariable @Positive(message = "Admin id must be positive") long id,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Name cannot be blank")
            @Size(max = 20, message = "Name must be up to 20 characters")
            String name,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Contact number cannot be blank")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Email cannot be blank")
            @Email(message = "Invalid email format")
            @Size(max = 50, message = "Email must be up to 50 characters")
            String email) {
        Admin updatedAdmin = adminService.updateAdmin(id, name, contactNumber, email);
        return ResponseEntity.ok(updatedAdmin);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAdmin(@PathVariable @Positive(message = "Admin id must be positive") long id) {
        adminService.deleteAdmin(id);
        return ResponseEntity
                .noContent()
                .build();
    }
}
