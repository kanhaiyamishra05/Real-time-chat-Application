package com.chatapp.controller;

import com.chatapp.dto.ChatRoomDTO;
import com.chatapp.dto.MessageDTO;
import com.chatapp.service.ChatService;
import com.chatapp.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ChatService chatService;
    private final UserService userService;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    public ChatController(ChatService chatService, UserService userService) {
        this.chatService = chatService;
        this.userService = userService;
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<ChatRoomDTO>> getMyRooms(@AuthenticationPrincipal UserDetails userDetails) {
        Long userId = userService.getUserByUsername(userDetails.getUsername()).getId();
        return ResponseEntity.ok(chatService.getUserRooms(userId));
    }

    @PostMapping("/rooms/group")
    public ResponseEntity<ChatRoomDTO> createGroup(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody Map<String, Object> body) {
        String name = (String) body.get("name");
        String description = (String) body.getOrDefault("description", "");
        @SuppressWarnings("unchecked")
        List<Integer> memberInts = (List<Integer>) body.getOrDefault("memberIds", List.of());
        List<Long> memberIds = memberInts.stream().map(Long::valueOf).toList();
        Long creatorId = userService.getUserByUsername(userDetails.getUsername()).getId();
        return ResponseEntity.ok(chatService.createGroupRoom(name, description, creatorId, memberIds));
    }

    @PostMapping("/rooms/private/{targetUserId}")
    public ResponseEntity<ChatRoomDTO> getPrivateRoom(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long targetUserId) {
        Long myId = userService.getUserByUsername(userDetails.getUsername()).getId();
        return ResponseEntity.ok(chatService.getOrCreatePrivateRoom(myId, targetUserId));
    }

    @GetMapping("/rooms/{roomId}/messages")
    public ResponseEntity<List<MessageDTO>> getMessages(
            @PathVariable Long roomId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(chatService.getRoomMessages(roomId, page, size));
    }

    @PostMapping("/rooms/{roomId}/read/{messageId}")
    public ResponseEntity<Void> markRead(
            @PathVariable Long roomId,
            @PathVariable Long messageId,
            @AuthenticationPrincipal UserDetails userDetails) {
        Long userId = userService.getUserByUsername(userDetails.getUsername()).getId();
        chatService.markAsRead(messageId, userId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> uploadFile(@RequestParam("file") MultipartFile file) {
        try {
            Path dir = Paths.get(uploadDir);
            if (!Files.exists(dir)) Files.createDirectories(dir);
            String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
            Files.copy(file.getInputStream(), dir.resolve(filename));
            Map<String, String> resp = new HashMap<>();
            resp.put("fileUrl", "/api/uploads/" + filename);
            resp.put("fileName", file.getOriginalFilename());
            return ResponseEntity.ok(resp);
        } catch (IOException e) {
            log.error("Upload failed", e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
