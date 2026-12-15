import OscdMenuNew from "@omicronenergy/oscd-menu-commons/oscd-menu-new.js";
import OscdMenuOpen from "@omicronenergy/oscd-menu-commons/oscd-menu-open.js";
import OscdMenuSave from "@omicronenergy/oscd-menu-commons/oscd-menu-save.js";
import OscdMenuFileClose from "@omicronenergy/oscd-menu-commons/oscd-menu-file-close.js";
import OscdMenuFileRename from "@omicronenergy/oscd-menu-commons/oscd-menu-file-rename.js";
import OscdMenuUndo from "@omicronenergy/oscd-menu-commons/oscd-menu-undo.js";
import OscdMenuRedo from "@omicronenergy/oscd-menu-commons/oscd-menu-redo.js";
import OscdMenuImportIed from "@omicronenergy/oscd-menu-import-ied";
import OscdMenuRemoveIEDs from "@openpowershift/oscd-menu-remove-ieds";
import OscdMenuValidate from "@omicronenergy/oscd-menu-validate";

import OscdEditorSld from "@omicronenergy/oscd-editor-sld";
import OscdEditorDiff from "@omicronenergy/oscd-editor-diff";
import OscdEditorSource from "@omicronenergy/oscd-editor-source";
import OscdEditorCommunication from "@omicronenergy/oscd-editor-communication/oscd-editor-communication.js";
import OscdEditorSubscriberMsgBinding from "@omicronenergy/oscd-editor-subscriber-msgbinding";
import OscdEditorSubscriberDataBinding from "@omicronenergy/oscd-editor-subscriber-databinding";
import OscdEditorTemplate from "@omicronenergy/oscd-editor-template/oscd-editor-template.js";
import { OscdEditorIED } from "@omicronenergy/oscd-editor-ied";

import OscdBackgroundEditV1 from "@omicronenergy/oscd-background-editv1";
import OscdBackgroundWizardEvents from "@omicronenergy/oscd-background-wizard-events/oscd-background-wizard-events.js";

import SclTemplateUpdate from "./plugins/scl-template-update/scl-template-update.js";

const importOscdTemplateGenerator = async () => {
  const originalDefine = CustomElementRegistry.prototype.define;

  // Temporary compatibility shim for duplicate registrations in the plugin.
  CustomElementRegistry.prototype.define = function (
    name,
    constructor,
    options,
  ) {
    try {
      return originalDefine.call(this, name, constructor, options);
    } catch (error) {
      const duplicateName =
        error instanceof DOMException &&
        error.name === "NotSupportedError" &&
        error.message.includes(`the name "${name}" has already been used`);

      if (!duplicateName) throw error;
    }
  };

  try {
    const { default: OscdTemplateGenerator } =
      await import("./plugins/oscd-template-generator/oscd-template-generator.js");

    return OscdTemplateGenerator;
  } finally {
    CustomElementRegistry.prototype.define = originalDefine;
  }
};

export const plugins = [
  {
    name: "Open",
    description: "Open an SCL file",
    icon: "folder-open",
    kind: "menu",
    requiresDoc: false,
    origin: "BuiltIn",
    translations: {
      de: {
        name: "Öffnen",
        description: "Öffnen einer SCL Datei",
      },
    },
    CoMPASActive: true,
    OMICRONgroup: "File",
  },
];

export const loadPlugins = async (oscdShell) => {
  const OscdTemplateGenerator = await importOscdTemplateGenerator();
  const registry = oscdShell.registry;
  registry.define("oscd-menu-open", OscdMenuOpen);
  registry.define("oscd-menu-save", OscdMenuSave);
  registry.define("oscd-menu-file-close", OscdMenuFileClose);
  registry.define("oscd-menu-file-rename", OscdMenuFileRename);
  registry.define("oscd-menu-new", OscdMenuNew);
  registry.define("oscd-menu-undo", OscdMenuUndo);
  registry.define("oscd-menu-redo", OscdMenuRedo);
  registry.define("oscd-menu-import-ied", OscdMenuImportIed);
  registry.define("oscd-menu-remove-ieds", OscdMenuRemoveIEDs);
  registry.define("oscd-menu-validate", OscdMenuValidate);
  registry.define("oscd-background-editv1", OscdBackgroundEditV1);
  registry.define("oscd-background-wizard-events", OscdBackgroundWizardEvents);
  registry.define("oscd-editor-sld", OscdEditorSld);
  registry.define("oscd-editor-diff", OscdEditorDiff);
  registry.define("oscd-editor-source", OscdEditorSource);
  registry.define("oscd-editor-ied", OscdEditorIED);
  registry.define("oscd-editor-communication", OscdEditorCommunication);
  registry.define(
    "oscd-editor-subscriber-msgbinding",
    OscdEditorSubscriberMsgBinding,
  );
  registry.define(
    "oscd-editor-subscriber-databinding",
    OscdEditorSubscriberDataBinding,
  );
  registry.define("oscd-template-generator", OscdTemplateGenerator);
  registry.define("scl-template-update", SclTemplateUpdate);
  registry.define("oscd-editor-template", OscdEditorTemplate);

  oscdShell.plugins = {
    menu: [
      {
        name: "File",
        translations: { de: "Datei" },
        icon: "folder",
        plugins: [
          {
            name: "Open File",
            translations: { de: "Datei öffnen" },
            icon: "folder_open",
            requireDoc: false,
            tagName: "oscd-menu-open",
          },
          {
            name: "New File",
            translations: { de: "Neu Datei" },
            icon: "create_new_folder",
            requireDoc: false,
            tagName: "oscd-menu-new",
          },
          {
            name: "Save File",
            translations: { de: "Datei speichern" },
            icon: "save",
            requireDoc: true,
            tagName: "oscd-menu-save",
          },
          {
            name: "Rename File",
            translations: { de: "Datei umbenennen" },
            icon: "edit",
            requireDoc: true,
            tagName: "oscd-menu-file-rename",
          },
          {
            name: "Close File",
            translations: { de: "Datei schließen" },
            icon: "close",
            requireDoc: true,
            tagName: "oscd-menu-file-close",
          },
        ],
      },
      {
        name: "Validating",
        translations: {
          de: "Validieren",
        },
        icon: "rule_folder",
        requireDoc: true,
        tagName: "oscd-menu-validate",
      },
      {
        name: "IED Management",
        translations: { de: "IED-Verwaltung" },
        icon: "developer_board",
        plugins: [
          {
            name: "Import IEDs",
            translations: { de: "Import IEDs" },
            requireDoc: true,
            icon: "snippet_folder",
            tagName: "oscd-menu-import-ied",
          },
          {
            name: "Rename IEDs",
            translations: { de: "Rename IEDs" },
            icon: "edit",
            requireDoc: true,
            src: "./plugins/oscd-rename-ieds/oscd-rename-ieds.js",
          },
          {
            name: "Virtual Template IED",
            translations: {
              de: "Virtual Template IED",
            },
            icon: "edit",
            requireDoc: true,
            src: "./plugins/virtual-template-ied/virtual-template-ied.js",
          },
          {
            name: "Remove IEDs",
            translations: { de: "Remove IEDs" },
            icon: "delete",
            requireDoc: true,
            tagName: "oscd-menu-remove-ieds",
          },
        ],
      },
      // {
      //   name: "Merge Project",
      //   translations: { de: "Merge Project" },
      //   icon: "merge_type",
      //   requireDoc: true,
      //   src: "https://openscd.github.io/plugins/src/menu/Merge.js",
      // },
      {
        name: "Edit",
        translations: { de: "Bearbeiten" },
        icon: "edit",
        plugins: [
          {
            name: "Undo",
            translations: { de: "Undo" },
            icon: "undo",
            requireDoc: true,
            tagName: "oscd-menu-undo",
          },
          {
            name: "Redo",
            translations: { de: "Redo" },
            icon: "redo",
            requireDoc: true,
            tagName: "oscd-menu-redo",
          },
        ],
      },
      {
        name: "SLD Tools",
        translations: { de: "SLD-Werkzeuge" },
        icon: "build",
        plugins: [
          {
            name: "Copy SLDv1 to SLD Private",
            translations: { de: "SLDv1 nach SLD Private kopieren" },
            icon: "content_copy",
            requireDoc: true,
            src: "https://omicronenergyoss.github.io/oscd-menu-coord-tools/oscd-menu-copy-sldv1-sldpriv.js",
          },
          {
            name: "Copy SLD Private to SLDv1",
            translations: { de: "SLD Private nach SLDv1 kopieren" },
            icon: "content_copy",
            requireDoc: true,
            src: "https://omicronenergyoss.github.io/oscd-menu-coord-tools/oscd-menu-copy-sldpriv-sldv1.js",
          },
          {
            name: "Clean SLD Coords",
            translations: { de: "SLD-Koordinaten bereinigen" },
            icon: "delete_sweep",
            requireDoc: true,
            src: "https://omicronenergyoss.github.io/oscd-menu-coord-tools/oscd-menu-sld-coords-cleaner.js",
          },
        ],
      },
    ],
    editor: [
      // {
      //   name: "SLD Designer",
      //   translations: {
      //     de: "SLD Designer",
      //   },
      //   icon: "add_box",
      //   requireDoc: true,
      //   src: "./plugins/oscd-editor-sld-temp/oscd-editor-sld.js",
      // },
      {
        name: "SLD Designer",
        translations: {
          de: "SLD Designer",
        },
        icon: "add_box",
        requireDoc: true,
        tagName: "oscd-editor-sld",
      },
      {
        name: "Substation",
        translations: {
          de: "Substation",
        },
        icon: "margin",
        requireDoc: true,
        src: "./plugins/oscd-editor-substation/oscd-editor-substation.js",
      },
      {
        name: "IED Editor",
        translations: {
          de: "IED Editor",
        },
        icon: "developer_board",
        requireDoc: true,
        tagName: "oscd-editor-ied",
      },
      {
        name: "Templates",
        translations: { de: "Vorlagen" },
        icon: "copy_all",
        plugins: [
          {
            name: "Template Generator",
            translations: {
              de: "Template Generator",
            },
            icon: "copy_all",
            requireDoc: true,
            tagName: "oscd-template-generator",
          },
          {
            name: "Template Update",
            translations: {
              de: "Template Update",
            },
            icon: "copy_all",
            requireDoc: true,
            tagName: "scl-template-update",
          },
          {
            name: "Template Editor",
            translations: {
              de: "Template Editor",
            },
            icon: "copy_all",
            requireDoc: true,
            tagName: "oscd-editor-template",
          },
          {
            name: "Bay Template Editor",
            translations: {
              de: "Bay Template Editor",
            },
            icon: "edit",
            requireDoc: true,
            src: "./plugins/oscd-bay-template-editor/bay-template-editor.js",
          },
          {
            name: "LNode Mapping",
            translations: {
              de: "LNode Mapping",
            },
            icon: "copy_all",
            requireDoc: true,
            src: "https://omicronenergyoss.github.io/oscd-editor-lnode-mapper/oscd-editor-lnode-mapper.js",
          },
        ],
      },
      // {
      //   name: "Bay Template Editor (ComPAS)",
      //   translations: {
      //     de: "Bay Template Editor (ComPAS)",
      //   },
      //   icon: "edit",
      //   requireDoc: true,
      //   src: "./plugins/scl-bay-template/scl-bay-template.js",
      // },
      {
        name: "Communication",
        translations: { de: "Kommunikation" },
        icon: "settings_ethernet",
        plugins: [
          {
            name: "Communication",
            translations: {
              de: "Communication",
            },
            icon: "settings_ethernet",
            requireDoc: true,
            tagName: "oscd-editor-communication",
          },
          {
            name: "Publisher",
            translations: {
              de: "Publisher",
            },
            src: "./plugins/oscd-editor-publisher/oscd-editor-publisher.js",
            icon: "publish",
            requireDoc: true,
          },
          {
            name: "Address Multicast (TP)",
            translations: {
              de: "Address Multicast (TP)",
            },
            icon: "auto_fix_normal",
            requireDoc: true,
            src: "./plugins/oscd-tp-multicast-naming/oscd-tp-multicast-naming.js",
          },
          {
            //Low priority plugin
            name: "Subscriber Message Binding",
            translations: {
              de: "Subscriber Message Binding",
            },
            icon: "link",
            requireDoc: true,
            tagName: "oscd-editor-subscriber-msgbinding",
          },
          {
            name: "Subscriber Data Binding",
            translations: {
              de: "Subscriber Data Binding",
            },
            icon: "link",
            requireDoc: true,
            tagName: "oscd-editor-subscriber-databinding",
          },
          {
            name: "Subscriber Later Binding",
            translations: {
              de: "Subscriber Later Binding",
            },
            icon: "link",
            requireDoc: true,
            src: "plugins/oscd-subscriber-later-binding/oscd-subscriber-later-binding.js",
          },
          {
            name: "Communication Mapping",
            translations: {
              de: "Communication Mapping",
            },
            icon: "link",
            requireDoc: true,
            src: "./vendor/oscd-editor-map-communication/dist/oscd-editor-map-communication.js",
          },
          {
            name: "Explore Communication",
            translations: {
              de: "Explore Communication",
            },
            icon: "lan",
            requireDoc: true,
            src: "./plugins/sprinteins-oscd-plugins/communication-explorer/index.js",
          },
          {
            name: "104",
            translations: {
              de: "104",
            },
            src: "./plugins/compas-official-plugins/plugins/dist/editors/Protocol104.js",
            icon: "settings_ethernet",
            requireDoc: true,
          },
        ],
      },
      {
        name: "Tools",
        translations: { de: "Werkzeuge" },
        icon: "build",
        plugins: [
          {
            name: "Cleanup",
            src: "./plugins/compas-official-plugins/plugins/dist/editors/Cleanup.js",
            icon: "cleaning_services",
            activeByDefault: false,
            kind: "editor",
            requireDoc: true,
          },
          {
            name: "Compare",
            translations: { de: "Vergleichen" },
            icon: "difference",
            requireDoc: true,
            tagName: "oscd-editor-diff",
          },
          {
            name: "Source Editor",
            translations: { de: "Source Editor" },
            icon: "code",
            requireDoc: true,
            // tagName: "oscd-editor-source",
            src: "https://omicronenergyoss.github.io/oscd-editor-source/oscd-editor-source.js",
          },
        ],
      },
    ],
    background: [
      {
        name: "EditV1 Events Listener",
        icon: "none",
        requireDoc: true,
        tagName: "oscd-background-editv1",
      },
      {
        name: "Wizard Events Listener",
        icon: "none",
        requireDoc: true,
        tagName: "oscd-background-wizard-events",
      },
    ],
  };
};
