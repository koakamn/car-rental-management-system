package com.example.controller;


import com.example.entity.User;
import com.example.service.UserService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<User> createUser(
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
            String email,
            @RequestParam
            @NotNull(message = "Date of birth cannot be null")
            @Past(message = "Date of birth must be in the past")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dateOfBirth
    ) {
        User createdUser = userService.createUser(name, contactNumber, email, dateOfBirth);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdUser);
    }

    @GetMapping
    public ResponseEntity<List<User>> getAllUsers(){
        List<User> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getUser(@PathVariable @Positive(message = "User id must be positive") long id) {
        User user = userService.getUser(id);
        return ResponseEntity.ok(user);
    }

    @PutMapping("/{id}")
    public ResponseEntity<User> updateUser(
            @PathVariable @Positive(message = "User id must be positive") long id,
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
        User updatedUser = userService.updateUser(id, name, contactNumber, email);
        return ResponseEntity.ok(updatedUser);
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<Boolean> checkUser(@PathVariable @Positive(message = "User id must be positive") long id) {
        boolean isAvailable = userService.isUserActive(id);
        return ResponseEntity.ok(isAvailable);

    }
}
