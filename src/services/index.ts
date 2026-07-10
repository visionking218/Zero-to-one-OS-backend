import { UserService } from './user.service';
import { VerifyAgentService } from './verifyAgent.service';
import { DiscussionAgentService } from './discussionAgent.service';
import { ChatService } from './chat.service';
import { RuleService } from './rule.service';
import { AdminService } from './admin.service';
import { ItemService } from './item.service';
import { ErrorService } from './error.service';
import { WhitelistService } from './whitelist.service';
import { IMGCREATER } from './imgCreater';
import { WorkSpaceService } from './workSpace.service';
import { RagService } from './rag.service';
import { BrainStormService } from './brainStorm.service';
import { BrainstormAgentService } from './brainstormAgents.service';

const verifyAgentService = new VerifyAgentService();
const discussionAgentService = new DiscussionAgentService();
const chatService = new ChatService();
const userService = new UserService();
const ruleService = new RuleService();
const adminService = new AdminService();
const itemService = new ItemService();
const errorService = new ErrorService();
const whitelistService = new WhitelistService();
const workSpaceService = new WorkSpaceService();
const imageCreater = new IMGCREATER();
const ragService = new RagService();
const brainStormService = new BrainStormService();
const brainstormAgentService = new BrainstormAgentService();
export {
    verifyAgentService,
    discussionAgentService,
    chatService,
    userService,
    ruleService,
    adminService,
    itemService,
    errorService,
    whitelistService,
    workSpaceService,
    imageCreater,
    ragService,
    brainStormService,
    brainstormAgentService,
}
