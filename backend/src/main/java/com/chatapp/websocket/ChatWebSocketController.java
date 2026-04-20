package com.chatapp.websocket;

import com.chatapp.dto.MessageDTO;
import com.chatapp.service.ChatService;
import com.chatapp.service.UserService;
import com.chatapp.service.impl.ChatServiceImpl;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class ChatWebSocketController {

    private static final Logger log = LoggerFactory.getLogger(ChatWebSocketController.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final ChatServiceImpl chatService;
    private final UserService userService;

    public ChatWebSocketController(SimpMessagingTemplate messagingTemplate,
                                   ChatServiceImpl chatService,
                                   UserService userService) {
        this.messagingTemplate = messagingTemplate;
        this.chatService = chatService;
        this.userService = userService;
    }

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload Map<String, Object> payload,
                            SimpMessageHeaderAccessor headerAccessor) {
        try {
            Long roomId   = Long.valueOf(payload.get("roomId").toString());
            String content  = (String) payload.get("content");
            String type     = (String) payload.getOrDefault("type", "TEXT");
            String fileUrl  = (String) payload.get("fileUrl");
            String fileName = (String) payload.get("fileName");

            String username = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : null;
            if (username == null) return;
            Long senderId = userService.getUserByUsername(username).getId();

            MessageDTO message = chatService.saveMessage(roomId, senderId, content, type, fileUrl, fileName);
            log.debug("Broadcasting message {} to room {}", message.getId(), roomId);
            messagingTemplate.convertAndSend("/topic/room/" + roomId, message);
        } catch (Exception e) {
            log.error("Error processing message", e);
        }
    }

    @MessageMapping("/chat.typing")
    public void typingIndicator(@Payload Map<String, Object> payload,
                                SimpMessageHeaderAccessor headerAccessor) {
        String username = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : "unknown";
        Long roomId = Long.valueOf(payload.get("roomId").toString());
        Boolean typing = (Boolean) payload.getOrDefault("typing", false);

        Map<String, Object> event = Map.of(
            "username", username,
            "roomId", roomId,
            "typing", typing
        );
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/typing", event);
    }

    @MessageMapping("/chat.read")
    public void markAsRead(@Payload Map<String, Object> payload,
                           SimpMessageHeaderAccessor headerAccessor) {
        String username  = headerAccessor.getUser() != null ? headerAccessor.getUser().getName() : null;
        if (username == null) return;
        Long messageId = Long.valueOf(payload.get("messageId").toString());
        Long userId    = userService.getUserByUsername(username).getId();
        chatService.markAsRead(messageId, userId);
    }
}
